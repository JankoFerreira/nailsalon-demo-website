import { useMemo, useState } from 'react';
import { api } from '../booking';
import { addDays, fmtDate, fmtTime, nowSast, toMinutes, todaySast, weekday } from '../booking/time';
import type { Block, Booking } from '../booking/types';
import { useAdmin } from './context';
import { useBlocks, useBookings } from './useBookings';
import { BookingDrawer } from './BookingDrawer';
import { Drawer, Field, timeOptions } from './ui';

const PX_PER_MIN = 1.6;

export function CalendarPage() {
  const { data, studioId, run } = useAdmin();
  const [date, setDate] = useState(todaySast);
  const [open, setOpen] = useState<Booking | null>(null);
  const [create, setCreate] = useState<{ staffId?: string; start?: number } | null>(null);
  const [blockForm, setBlockForm] = useState<null | { staffId: string; start: number; end: number; reason: string }>(null);
  const [showCancelled, setShowCancelled] = useState(false);

  const studio = data.studios.find((s) => s.id === studioId)!;
  const bookings = useBookings({ from: date, to: date, studioId }) ?? [];
  const blocks = useBlocks({ from: date, to: date, studioId });
  const hours = studio.hours[weekday(date)];

  const staff = useMemo(() => {
    const day = weekday(date);
    const withBookings = new Set(bookings.map((b) => b.staffId));
    return data.staff.filter((s) => s.studioId === studioId && ((s.active && s.days.includes(day)) || withBookings.has(s.id)));
  }, [data.staff, studioId, date, bookings]);

  const dayStart = Math.min(hours ? toMinutes(hours.open) : 9 * 60, ...bookings.map((b) => b.start)) - 30;
  const dayEnd = Math.max(hours ? toMinutes(hours.close) : 17 * 60, ...bookings.map((b) => b.end)) + 30;
  const top = (m: number) => (m - dayStart) * PX_PER_MIN;
  const visible = bookings.filter((b) => showCancelled || b.status !== 'cancelled');
  const now = nowSast();
  const svc = (id: string) => data.services.find((s) => s.id === id);
  const totals = visible.filter((b) => b.status !== 'cancelled');

  const clickColumn = (staffId: string, e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const mins = Math.floor((e.clientY - rect.top) / PX_PER_MIN / 15) * 15 + dayStart;
    setCreate({ staffId, start: Math.max(dayStart, mins) });
  };

  const removeBlock = async (b: Block) => {
    if (!window.confirm(`Remove "${b.reason || 'Blocked time'}" (${fmtTime(b.start)}–${fmtTime(b.end)})?`)) return;
    await run(() => api.deleteBlock(b.id), 'Blocked time removed');
  };

  const hourMarks: number[] = [];
  for (let m = Math.ceil(dayStart / 60) * 60; m <= dayEnd; m += 60) hourMarks.push(m);

  return (
    <div className="adm-cal">
      <div className="adm-cal-bar">
        <div className="adm-cal-nav">
          <button type="button" className="adm-btn adm-btn--sm" onClick={() => setDate(addDays(date, -1))} aria-label="Previous day">‹</button>
          <button type="button" className="adm-btn adm-btn--sm" onClick={() => setDate(todaySast())}>Today</button>
          <button type="button" className="adm-btn adm-btn--sm" onClick={() => setDate(addDays(date, 1))} aria-label="Next day">›</button>
          <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="Go to date" />
        </div>
        <h2>{fmtDate(date)}</h2>
        <div className="adm-cal-tools">
          <label className="adm-check">
            <input type="checkbox" checked={showCancelled} onChange={(e) => setShowCancelled(e.target.checked)} /> Show cancelled
          </label>
          <button type="button" className="adm-btn adm-btn--sm" onClick={() => setBlockForm({ staffId: '', start: 12 * 60, end: 13 * 60, reason: '' })}>Block time</button>
          <button type="button" className="adm-btn adm-btn--sm adm-btn--primary" onClick={() => setCreate({})}>+ Booking</button>
        </div>
      </div>
      <p className="adm-muted adm-small">
        {hours ? `Open ${hours.open}–${hours.close}` : 'Studio closed'} · {totals.length} bookings · R
        {totals.reduce((s, b) => s + b.price, 0).toLocaleString('en-ZA')} booked · Tap an empty space to add a booking.
      </p>

      {staff.length === 0 ? (
        <div className="adm-empty">No team members are working on this day.</div>
      ) : (
        <div className="adm-cal-scroll">
          <div className="adm-cal-grid" style={{ gridTemplateColumns: `56px repeat(${staff.length}, minmax(150px, 1fr))` }}>
            <div className="adm-cal-corner" />
            {staff.map((s) => (
              <div key={s.id} className="adm-cal-head">
                <span className="adm-dot" style={{ background: s.color }} />
                <div>
                  <strong>{s.name.split(' ')[0]}</strong>
                  <small>{bookings.filter((b) => b.staffId === s.id && b.status !== 'cancelled').length} bookings</small>
                </div>
              </div>
            ))}

            <div className="adm-cal-times" style={{ height: (dayEnd - dayStart) * PX_PER_MIN }}>
              {hourMarks.map((m) => (
                <span key={m} style={{ top: top(m) }}>{fmtTime(m)}</span>
              ))}
            </div>

            {staff.map((s) => (
              <div
                key={s.id}
                className="adm-cal-col"
                style={{ height: (dayEnd - dayStart) * PX_PER_MIN }}
                onClick={(e) => clickColumn(s.id, e)}
                data-cursor="Add"
              >
                {hourMarks.map((m) => (
                  <i key={m} className="adm-cal-line" style={{ top: top(m) }} />
                ))}
                {hours && (
                  <>
                    <i className="adm-cal-closed" style={{ top: 0, height: top(toMinutes(hours.open)) }} />
                    <i className="adm-cal-closed" style={{ top: top(toMinutes(hours.close)), bottom: 0 }} />
                  </>
                )}
                {date === now.date && now.minutes > dayStart && now.minutes < dayEnd && <i className="adm-cal-now" style={{ top: top(now.minutes) }} />}
                {blocks
                  .filter((b) => b.staffId === null || b.staffId === s.id)
                  .map((b) => (
                    <button
                      type="button"
                      key={b.id}
                      className="adm-cal-block"
                      style={{ top: top(b.start), height: (b.end - b.start) * PX_PER_MIN }}
                      onClick={() => removeBlock(b)}
                      title="Click to remove"
                    >
                      <strong>{b.reason || 'Blocked'}</strong>
                      <small>{fmtTime(b.start)}–{fmtTime(b.end)}</small>
                    </button>
                  ))}
                {visible
                  .filter((b) => b.staffId === s.id)
                  .map((b) => (
                    <button
                      type="button"
                      key={b.id}
                      className={`adm-cal-item adm-cal-item--${b.status}${b.end - b.start < 40 ? ' adm-cal-item--short' : ''}`}
                      style={{ top: top(b.start), height: Math.max(26, (b.end - b.start) * PX_PER_MIN - 2), ['--c' as string]: s.color }}
                      onClick={() => setOpen(b)}
                    >
                      <strong>{b.client.name}</strong>
                      <small>{fmtTime(b.start)}–{fmtTime(b.end)} · {svc(b.serviceId)?.name}</small>
                    </button>
                  ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {open && <BookingDrawer booking={open} onClose={() => setOpen(null)} />}
      {create && <BookingDrawer preset={{ date, ...create }} onClose={() => setCreate(null)} />}
      {blockForm && (
        <Drawer
          title="Block time"
          onClose={() => setBlockForm(null)}
          footer={
            <>
              <button type="button" className="adm-btn" onClick={() => setBlockForm(null)}>Cancel</button>
              <button
                type="button"
                className="adm-btn adm-btn--primary"
                onClick={async () => {
                  const r = await run(
                    () => api.createBlock({ studioId, staffId: blockForm.staffId || null, date, start: blockForm.start, end: blockForm.end, reason: blockForm.reason }),
                    'Time blocked',
                  );
                  if (r) setBlockForm(null);
                }}
              >
                Block time
              </button>
            </>
          }
        >
          <p className="adm-muted">Blocked time can’t be booked online. Use it for breaks, training or leave.</p>
          <div className="adm-form">
            <Field label="Who" wide>
              <select value={blockForm.staffId} onChange={(e) => setBlockForm({ ...blockForm, staffId: e.target.value })}>
                <option value="">Whole studio</option>
                {data.staff.filter((s) => s.studioId === studioId).map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </Field>
            <Field label="From">
              <select value={blockForm.start} onChange={(e) => setBlockForm({ ...blockForm, start: Number(e.target.value) })}>
                {timeOptions().map((t) => <option key={t} value={t}>{fmtTime(t)}</option>)}
              </select>
            </Field>
            <Field label="To">
              <select value={blockForm.end} onChange={(e) => setBlockForm({ ...blockForm, end: Number(e.target.value) })}>
                {timeOptions().map((t) => <option key={t} value={t}>{fmtTime(t)}</option>)}
              </select>
            </Field>
            <Field label="Reason" wide>
              <input value={blockForm.reason} placeholder="e.g. Lunch, training, leave" onChange={(e) => setBlockForm({ ...blockForm, reason: e.target.value })} />
            </Field>
          </div>
          <p className="adm-muted adm-small">For {fmtDate(date)}.</p>
        </Drawer>
      )}
    </div>
  );
}
