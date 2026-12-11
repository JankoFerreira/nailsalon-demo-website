import { useState } from 'react';
import { api } from '../booking';
import { fmtDate, fmtDuration, fmtPrice, fmtTime, todaySast, weekday } from '../booking/time';
import type { Booking, BookingStatus } from '../booking/types';
import { serviceCategories } from '../data/site';
import { useAdmin, waNumber } from './context';
import { Drawer, Field, StatusPill, timeOptions } from './ui';

type Props = {
  booking?: Booking; // undefined = new booking
  preset?: { date?: string; start?: number; staffId?: string };
  onClose: () => void;
};

export function BookingDrawer({ booking, preset, onClose }: Props) {
  const { data, studioId, run } = useAdmin();
  const isNew = !booking;
  const [editing, setEditing] = useState(isNew);
  const studio = data.studios.find((s) => s.id === (booking?.studioId ?? studioId))!;
  const studioStaff = data.staff.filter((s) => s.studioId === studio.id && (s.active || s.id === booking?.staffId));
  const [form, setForm] = useState(() => ({
    name: booking?.client.name ?? '',
    phone: booking?.client.phone ?? '',
    email: booking?.client.email ?? '',
    serviceId: booking?.serviceId ?? '',
    staffId: booking?.staffId ?? preset?.staffId ?? studioStaff[0]?.id ?? '',
    date: booking?.date ?? preset?.date ?? todaySast(),
    start: booking?.start ?? preset?.start ?? 10 * 60,
    price: booking?.price ?? 0,
    notes: booking?.notes ?? '',
  }));
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  const service = data.services.find((s) => s.id === (editing ? form.serviceId : booking?.serviceId));
  const staff = data.staff.find((s) => s.id === (editing ? form.staffId : booking?.staffId));
  const staffMember = data.staff.find((s) => s.id === form.staffId);
  const serviceChoices = data.services.filter(
    (s) => (s.active && s.bookable && (!staffMember || staffMember.categories.includes(s.categoryId))) || s.id === booking?.serviceId,
  );
  const hours = studio.hours[weekday(form.date)];

  const save = async () => {
    if (!form.serviceId) return;
    setBusy(true);
    const payload = {
      studioId: studio.id,
      serviceId: form.serviceId,
      staffId: form.staffId,
      date: form.date,
      start: Number(form.start),
      client: { name: form.name, phone: form.phone, email: form.email || undefined },
      notes: form.notes,
      price: Number(form.price) || service?.price || 0,
    };
    const result = isNew
      ? await run(() => api.adminCreateBooking(payload), 'Booking added')
      : await run(() => api.updateBooking(booking!.id, payload), 'Booking updated');
    setBusy(false);
    if (result) onClose();
  };

  const setStatus = async (status: BookingStatus, label: string) => {
    if (!booking) return;
    if (status === 'cancelled' && !window.confirm(`Cancel ${booking.client.name}'s booking? The time slot will open up again.`)) return;
    const result = await run(() => api.updateBooking(booking.id, { status }), label);
    if (result) onClose();
  };

  const footer = editing ? (
    <>
      <button type="button" className="adm-btn" onClick={isNew ? onClose : () => setEditing(false)}>Cancel</button>
      <button type="button" className="adm-btn adm-btn--primary" onClick={save} disabled={busy || !form.serviceId || !form.name || !form.phone}>
        {busy ? 'Saving…' : isNew ? 'Add booking' : 'Save changes'}
      </button>
    </>
  ) : booking ? (
    <>
      {booking.status === 'confirmed' ? (
        <>
          <button type="button" className="adm-btn adm-btn--danger-ghost" onClick={() => setStatus('cancelled', 'Booking cancelled')}>Cancel booking</button>
          <button type="button" className="adm-btn" onClick={() => setStatus('no_show', 'Marked as no-show')}>No-show</button>
          <button type="button" className="adm-btn adm-btn--primary" onClick={() => setStatus('completed', 'Marked as completed')}>Complete</button>
        </>
      ) : (
        <button type="button" className="adm-btn" onClick={() => setStatus('confirmed', 'Booking restored')}>Restore to confirmed</button>
      )}
    </>
  ) : null;

  return (
    <Drawer title={isNew ? 'New booking' : `Booking ${booking!.ref}`} onClose={onClose} footer={footer}>
      {!editing && booking ? (
        <div className="adm-detail">
          <div className="adm-detail-head">
            <StatusPill status={booking.status} />
            <span className="adm-muted">{booking.source === 'online' ? 'Booked online' : 'Added by staff'} · {new Date(booking.createdAt).toLocaleDateString('en-ZA')}</span>
          </div>
          <h3>{booking.client.name}</h3>
          <div className="adm-contact">
            <a className="adm-btn adm-btn--sm" href={`tel:${booking.client.phone.replace(/\s/g, '')}`}>Call {booking.client.phone}</a>
            <a
              className="adm-btn adm-btn--sm adm-btn--wa"
              target="_blank"
              rel="noreferrer"
              href={`https://wa.me/${waNumber(booking.client.phone)}?text=${encodeURIComponent(
                `Hi ${booking.client.name.split(' ')[0]}, this is Aurelia ${studio.name}. Just a reminder of your ${service?.name ?? 'appointment'} on ${fmtDate(booking.date)} at ${fmtTime(booking.start)}. See you soon!`,
              )}`}
            >
              WhatsApp reminder
            </a>
            {booking.client.email && <a className="adm-btn adm-btn--sm" href={`mailto:${booking.client.email}`}>Email</a>}
          </div>
          <dl className="adm-dl">
            <div><dt>Treatment</dt><dd>{service?.name ?? 'Removed service'} <span className="adm-muted">· {fmtDuration(booking.end - booking.start)}</span></dd></div>
            <div><dt>When</dt><dd>{fmtDate(booking.date)} · {fmtTime(booking.start)}–{fmtTime(booking.end)}</dd></div>
            <div><dt>With</dt><dd>{staff?.name ?? '—'}</dd></div>
            <div><dt>Studio</dt><dd>{studio.name}</dd></div>
            <div><dt>Price</dt><dd>{fmtPrice(booking.price)}</dd></div>
            {booking.client.email && <div><dt>Email</dt><dd>{booking.client.email}</dd></div>}
            {booking.notes && <div><dt>Notes</dt><dd>{booking.notes}</dd></div>}
          </dl>
          {booking.status === 'confirmed' && (
            <button type="button" className="adm-btn adm-btn--block" onClick={() => setEditing(true)}>Edit or reschedule</button>
          )}
        </div>
      ) : (
        <div className="adm-form">
          <Field label="Client name">
            <input value={form.name} onChange={(e) => set({ name: e.target.value })} autoFocus={isNew} />
          </Field>
          <Field label="Mobile">
            <input type="tel" value={form.phone} onChange={(e) => set({ phone: e.target.value })} />
          </Field>
          <Field label="Email (optional)" wide>
            <input type="email" value={form.email} onChange={(e) => set({ email: e.target.value })} />
          </Field>
          <Field label="Team member">
            <select value={form.staffId} onChange={(e) => set({ staffId: e.target.value })}>
              {studioStaff.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Treatment">
            <select
              value={form.serviceId}
              onChange={(e) => {
                const svc = data.services.find((s) => s.id === e.target.value);
                set({ serviceId: e.target.value, price: svc?.price ?? 0 });
              }}
            >
              <option value="">Choose…</option>
              {serviceCategories.map((c) => {
                const items = serviceChoices.filter((s) => s.categoryId === c.id);
                return items.length ? (
                  <optgroup key={c.id} label={c.label}>
                    {items.map((s) => (
                      <option key={s.id} value={s.id}>{s.name} · {fmtDuration(s.durationMin)}</option>
                    ))}
                  </optgroup>
                ) : null;
              })}
            </select>
          </Field>
          <Field label="Date" hint={hours ? `Open ${hours.open}–${hours.close}` : 'Studio closed on this day'}>
            <input type="date" value={form.date} onChange={(e) => set({ date: e.target.value })} />
          </Field>
          <Field label="Start time" hint={service ? `Ends ${fmtTime(Number(form.start) + service.durationMin)}` : undefined}>
            <select value={form.start} onChange={(e) => set({ start: Number(e.target.value) })}>
              {timeOptions().map((t) => (
                <option key={t} value={t}>{fmtTime(t)}</option>
              ))}
            </select>
          </Field>
          <Field label="Price (R)">
            <input type="number" min={0} step={10} value={form.price} onChange={(e) => set({ price: Number(e.target.value) })} />
          </Field>
          <Field label="Notes" wide>
            <textarea rows={3} value={form.notes} onChange={(e) => set({ notes: e.target.value })} />
          </Field>
        </div>
      )}
    </Drawer>
  );
}
