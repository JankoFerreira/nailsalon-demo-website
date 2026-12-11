import { useState } from 'react';
import { addDays, fmtDate, fmtPrice, fmtTime, todaySast } from '../booking/time';
import type { Booking, BookingQuery, BookingStatus } from '../booking/types';
import { useAdmin } from './context';
import { useBookings } from './useBookings';
import { BookingDrawer } from './BookingDrawer';
import { Empty, StatusPill } from './ui';

const ranges = {
  upcoming: () => ({ from: todaySast(), to: addDays(todaySast(), 365) }),
  today: () => ({ from: todaySast(), to: todaySast() }),
  week: () => ({ from: todaySast(), to: addDays(todaySast(), 6) }),
  past: () => ({ from: addDays(todaySast(), -365), to: addDays(todaySast(), -1) }),
  all: () => ({ from: undefined, to: undefined }),
};
type Range = keyof typeof ranges;

export function BookingsPage() {
  const { data, studioId } = useAdmin();
  const [range, setRange] = useState<Range>('upcoming');
  const [status, setStatus] = useState<BookingStatus | 'all'>('all');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<Booking | null>(null);
  const [creating, setCreating] = useState(false);
  const q: BookingQuery = { ...ranges[range](), studioId, status, search: search.trim() || undefined };
  const list = useBookings(q);
  const rows = range === 'past' && list ? [...list].reverse() : list;

  const svc = (id: string) => data.services.find((s) => s.id === id)?.name ?? '—';
  const who = (id: string) => data.staff.find((s) => s.id === id);

  const exportCsv = () => {
    if (!rows) return;
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = [
      ['Reference', 'Date', 'Start', 'End', 'Client', 'Phone', 'Email', 'Treatment', 'Team member', 'Price', 'Status', 'Source', 'Notes'].map(esc).join(','),
      ...rows.map((b) =>
        [b.ref, b.date, fmtTime(b.start), fmtTime(b.end), b.client.name, b.client.phone, b.client.email ?? '', svc(b.serviceId), who(b.staffId)?.name ?? '', b.price, b.status, b.source, b.notes ?? '']
          .map(esc)
          .join(','),
      ),
    ];
    const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `aurelia-bookings-${todaySast()}.csv` });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="adm-filters">
        <div className="adm-seg" role="group" aria-label="Date range">
          {(['upcoming', 'today', 'week', 'past', 'all'] as Range[]).map((r) => (
            <button key={r} type="button" className={range === r ? 'is-active' : ''} onClick={() => setRange(r)}>
              {{ upcoming: 'Upcoming', today: 'Today', week: 'Next 7 days', past: 'Past', all: 'All' }[r]}
            </button>
          ))}
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value as BookingStatus | 'all')} aria-label="Status">
          <option value="all">All statuses</option>
          <option value="confirmed">Confirmed</option>
          <option value="completed">Completed</option>
          <option value="no_show">No-show</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <input type="search" placeholder="Search name, phone or reference" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search bookings" />
        <div className="adm-filters-end">
          <button type="button" className="adm-btn adm-btn--sm" onClick={exportCsv} disabled={!rows?.length}>Export CSV</button>
          <button type="button" className="adm-btn adm-btn--sm adm-btn--primary" onClick={() => setCreating(true)}>+ New booking</button>
        </div>
      </div>

      {!rows ? (
        <div className="adm-loading">Loading…</div>
      ) : rows.length === 0 ? (
        <Empty>No bookings match these filters.</Empty>
      ) : (
        <>
          <p className="adm-muted adm-small">
            {rows.length} bookings · {fmtPrice(rows.filter((b) => b.status !== 'cancelled' && b.status !== 'no_show').reduce((s, b) => s + b.price, 0))}
          </p>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Client</th>
                  <th>Treatment</th>
                  <th>With</th>
                  <th className="num">Price</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((b) => (
                  <tr key={b.id} onClick={() => setOpen(b)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setOpen(b)}>
                    <td data-label="When">
                      <strong>{fmtDate(b.date)}</strong>
                      <small>{fmtTime(b.start)}–{fmtTime(b.end)}</small>
                    </td>
                    <td data-label="Client">
                      <strong>{b.client.name}</strong>
                      <small>{b.client.phone} · {b.ref}</small>
                    </td>
                    <td data-label="Treatment">{svc(b.serviceId)}</td>
                    <td data-label="With">
                      <span className="adm-dot" style={{ background: who(b.staffId)?.color }} /> {who(b.staffId)?.name.split(' ')[0]}
                    </td>
                    <td data-label="Price" className="num">{fmtPrice(b.price)}</td>
                    <td data-label="Status"><StatusPill status={b.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {open && <BookingDrawer booking={open} onClose={() => setOpen(null)} />}
      {creating && <BookingDrawer onClose={() => setCreating(false)} />}
    </div>
  );
}
