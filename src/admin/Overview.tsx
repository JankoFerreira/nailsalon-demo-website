import { useState } from 'react';
import { addDays, dayShort, fmtDate, fmtPrice, fmtTime, nowSast, todaySast } from '../booking/time';
import type { Booking } from '../booking/types';
import { useAdmin } from './context';
import { useBookings } from './useBookings';
import { BookingDrawer } from './BookingDrawer';
import { Empty, StatusPill } from './ui';

const earning = (b: Booking) => b.status === 'confirmed' || b.status === 'completed';

export function Overview() {
  const { data, studioId } = useAdmin();
  const today = todaySast();
  const weekStart = addDays(today, -((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7)); // Monday
  const list = useBookings({ from: addDays(today, -30), to: addDays(today, 7), studioId });
  const [open, setOpen] = useState<Booking | null>(null);
  const [creating, setCreating] = useState(false);

  if (!list) return <div className="adm-loading">Loading…</div>;

  const svc = (id: string) => data.services.find((s) => s.id === id)?.name ?? '—';
  const who = (id: string) => data.staff.find((s) => s.id === id);
  const todays = list.filter((b) => b.date === today && b.status !== 'cancelled');
  const nowMin = nowSast().minutes;
  const upNext = todays.filter((b) => b.status === 'confirmed' && b.end > nowMin);
  const week = list.filter((b) => b.date >= weekStart && b.date <= addDays(weekStart, 6) && earning(b));
  const past30 = list.filter((b) => b.date < today && b.date >= addDays(today, -30) && b.status !== 'cancelled');
  const noShowRate = past30.length ? Math.round((past30.filter((b) => b.status === 'no_show').length / past30.length) * 100) : 0;
  const online = past30.length ? Math.round((list.filter((b) => b.source === 'online').length / list.length) * 100) : 0;
  const recent = [...list].filter((b) => b.source === 'online').sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);

  const next7 = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(today, i);
    const items = list.filter((b) => b.date === d && b.status !== 'cancelled');
    return { d, count: items.length, value: items.reduce((s, b) => s + b.price, 0) };
  });
  const maxCount = Math.max(1, ...next7.map((x) => x.count));

  return (
    <div className="adm-overview">
      <div className="adm-actions-row">
        <p className="adm-muted">{fmtDate(today)} · {data.studios.find((s) => s.id === studioId)?.name}</p>
        <button type="button" className="adm-btn adm-btn--primary" onClick={() => setCreating(true)}>+ New booking</button>
      </div>

      <div className="adm-kpis">
        <div className="adm-kpi">
          <span>Today</span>
          <strong>{todays.length}</strong>
          <small>{todays.length === 1 ? 'appointment' : 'appointments'}</small>
        </div>
        <div className="adm-kpi">
          <span>Today’s takings</span>
          <strong>{fmtPrice(todays.filter(earning).reduce((s, b) => s + b.price, 0))}</strong>
          <small>booked value</small>
        </div>
        <div className="adm-kpi">
          <span>This week</span>
          <strong>{fmtPrice(week.reduce((s, b) => s + b.price, 0))}</strong>
          <small>{week.length} bookings</small>
        </div>
        <div className="adm-kpi">
          <span>No-shows (30 days)</span>
          <strong>{noShowRate}%</strong>
          <small>{online}% booked online</small>
        </div>
      </div>

      <div className="adm-grid-2">
        <section className="adm-card">
          <header><h2>Up next today</h2><a href="#/admin/calendar">Open calendar →</a></header>
          {upNext.length ? (
            <ul className="adm-list">
              {upNext.map((b) => (
                <li key={b.id}>
                  <button type="button" onClick={() => setOpen(b)}>
                    <time>{fmtTime(b.start)}</time>
                    <span className="adm-dot" style={{ background: who(b.staffId)?.color }} />
                    <span className="adm-list-main">
                      <strong>{b.client.name}</strong>
                      <small>{svc(b.serviceId)} · {who(b.staffId)?.name.split(' ')[0]}</small>
                    </span>
                    <b>{fmtPrice(b.price)}</b>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Nothing else booked for today.</Empty>
          )}
        </section>

        <section className="adm-card">
          <header><h2>Next 7 days</h2></header>
          <div className="adm-bars" role="img" aria-label="Bookings per day for the next 7 days">
            {next7.map((x) => (
              <div key={x.d} className="adm-bar">
                <span className="adm-bar-val">{x.count}</span>
                <span className="adm-bar-fill" style={{ height: `${(x.count / maxCount) * 100}%` }} />
                <small>{x.d === today ? 'Today' : dayShort(x.d)}</small>
              </div>
            ))}
          </div>
          <p className="adm-muted adm-small">{fmtPrice(next7.reduce((s, x) => s + x.value, 0))} booked over the next week</p>
        </section>
      </div>

      <section className="adm-card">
        <header><h2>Latest online bookings</h2><a href="#/admin/bookings">All bookings →</a></header>
        {recent.length ? (
          <ul className="adm-list">
            {recent.map((b) => (
              <li key={b.id}>
                <button type="button" onClick={() => setOpen(b)}>
                  <time>{fmtDate(b.date).replace(/ \d{4}$/, '')}</time>
                  <span className="adm-list-main">
                    <strong>{b.client.name}</strong>
                    <small>{svc(b.serviceId)} · {fmtTime(b.start)}</small>
                  </span>
                  <StatusPill status={b.status} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>No online bookings yet.</Empty>
        )}
      </section>

      {open && <BookingDrawer booking={open} onClose={() => setOpen(null)} />}
      {creating && <BookingDrawer onClose={() => setCreating(false)} />}
    </div>
  );
}
