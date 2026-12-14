import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type { Block, Booking, PublicData, Service, Settings, Staff, Studio } from '../src/booking/types';
import { seedData } from '../src/booking/seed';

const file = process.env.DATABASE_PATH ?? './data/aurelia.db';
if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });

export const db = new DatabaseSync(file);
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA busy_timeout = 5000;
  CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS bookings (
    id TEXT PRIMARY KEY, ref TEXT UNIQUE NOT NULL, studio_id TEXT NOT NULL, staff_id TEXT NOT NULL,
    date TEXT NOT NULL, start INTEGER NOT NULL, end INTEGER NOT NULL, status TEXT NOT NULL,
    search TEXT NOT NULL, data TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS bookings_day ON bookings (studio_id, date);
  CREATE TABLE IF NOT EXISTS blocks (id TEXT PRIMARY KEY, studio_id TEXT NOT NULL, date TEXT NOT NULL, data TEXT NOT NULL);
  CREATE INDEX IF NOT EXISTS blocks_day ON blocks (studio_id, date);
  CREATE TABLE IF NOT EXISTS admins (email TEXT PRIMARY KEY, hash TEXT NOT NULL, created_at TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, email TEXT NOT NULL, expires_at INTEGER NOT NULL);
`);

// ---- salon config (studios, staff, services, settings) -----------------------
const getKv = <T>(key: string): T | null => {
  const row = db.prepare('SELECT value FROM kv WHERE key = ?').get(key) as { value: string } | undefined;
  return row ? (JSON.parse(row.value) as T) : null;
};
const setKv = (key: string, value: unknown) =>
  db.prepare('INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, JSON.stringify(value));

if (!getKv('studios')) {
  const seed = seedData();
  setKv('studios', seed.studios);
  setKv('staff', seed.staff);
  setKv('services', seed.services);
  setKv('settings', seed.settings);
  console.log('[db] Seeded salon data');
}

export const config = {
  all: (): PublicData => ({
    studios: getKv<Studio[]>('studios') ?? [],
    staff: getKv<Staff[]>('staff') ?? [],
    services: getKv<Service[]>('services') ?? [],
    settings: getKv<Settings>('settings')!,
  }),
  saveStudios: (v: Studio[]) => setKv('studios', v),
  saveStaff: (v: Staff[]) => setKv('staff', v),
  saveServices: (v: Service[]) => setKv('services', v),
  saveSettings: (v: Settings) => setKv('settings', v),
};

// ---- bookings ------------------------------------------------------------------
const rowToBooking = (r: { data: string }) => JSON.parse(r.data) as Booking;
const searchText = (b: Booking) => `${b.ref} ${b.client.name} ${b.client.phone.replace(/\s/g, '')} ${b.client.email ?? ''}`.toLowerCase();

export const bookings = {
  forDay: (studioId: string, date: string) =>
    (db.prepare('SELECT data FROM bookings WHERE studio_id = ? AND date = ?').all(studioId, date) as { data: string }[]).map(rowToBooking),
  get: (id: string) => {
    const r = db.prepare('SELECT data FROM bookings WHERE id = ?').get(id) as { data: string } | undefined;
    return r ? rowToBooking(r) : null;
  },
  usesService: (serviceId: string) =>
    Boolean(
      db
        .prepare(
          "SELECT 1 FROM bookings WHERE json_extract(data, '$.serviceId') = ? OR EXISTS (SELECT 1 FROM json_each(data, '$.serviceIds') WHERE value = ?) LIMIT 1",
        )
        .get(serviceId, serviceId),
    ),
  list: (q: { from?: string; to?: string; studioId?: string; status?: string; search?: string }) => {
    const where: string[] = [];
    const args: (string | number)[] = [];
    if (q.from) (where.push('date >= ?'), args.push(q.from));
    if (q.to) (where.push('date <= ?'), args.push(q.to));
    if (q.studioId) (where.push('studio_id = ?'), args.push(q.studioId));
    if (q.status && q.status !== 'all') (where.push('status = ?'), args.push(q.status));
    if (q.search) (where.push('search LIKE ?'), args.push(`%${q.search.toLowerCase().replace(/\s/g, '').replace(/[%_]/g, '')}%`));
    const sql = `SELECT data FROM bookings ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY date, start LIMIT 2000`;
    return (db.prepare(sql).all(...args) as { data: string }[]).map(rowToBooking);
  },
  insert: (b: Booking) =>
    db
      .prepare('INSERT INTO bookings (id, ref, studio_id, staff_id, date, start, end, status, search, data) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(b.id, b.ref, b.studioId, b.staffId, b.date, b.start, b.end, b.status, searchText(b).replace(/\s/g, ''), JSON.stringify(b)),
  update: (b: Booking) =>
    db
      .prepare('UPDATE bookings SET studio_id = ?, staff_id = ?, date = ?, start = ?, end = ?, status = ?, search = ?, data = ? WHERE id = ?')
      .run(b.studioId, b.staffId, b.date, b.start, b.end, b.status, searchText(b).replace(/\s/g, ''), JSON.stringify(b), b.id),
};

export const blocks = {
  forDay: (studioId: string, date: string) =>
    (db.prepare('SELECT data FROM blocks WHERE studio_id = ? AND date = ?').all(studioId, date) as { data: string }[]).map((r) => JSON.parse(r.data) as Block),
  list: (from: string, to: string, studioId?: string) =>
    (
      db.prepare(`SELECT data FROM blocks WHERE date >= ? AND date <= ? ${studioId ? 'AND studio_id = ?' : ''}`).all(...(studioId ? [from, to, studioId] : [from, to])) as {
        data: string;
      }[]
    ).map((r) => JSON.parse(r.data) as Block),
  insert: (b: Block) => db.prepare('INSERT INTO blocks (id, studio_id, date, data) VALUES (?, ?, ?, ?)').run(b.id, b.studioId, b.date, JSON.stringify(b)),
  remove: (id: string) => db.prepare('DELETE FROM blocks WHERE id = ?').run(id),
};

/** Runs fn inside a write transaction, so two clients can't book the same slot. */
export function transaction<T>(fn: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
