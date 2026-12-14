import { Hono, type Context } from 'hono';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { secureHeaders } from 'hono/secure-headers';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import type { Block, Booking, BookingStatus, Service, Settings, Staff, Studio } from '../src/booking/types';
import { availableSlots, bookingServiceIds, combineServices, makeId, makeRef, resolveBooking } from '../src/booking/slots';
import { addDays, isValidDate, todaySast } from '../src/booking/time';
import { blocks, bookings, config, transaction } from './db';
import { csrf, currentAdmin, ensureAdmin, login, logout, rateLimit, requireAdmin } from './auth';

ensureAdmin();

const app = new Hono();
const api = new Hono();

class HttpError extends Error {
  constructor(message: string, public status: 400 | 401 | 404 | 409 = 400) {
    super(message);
  }
}

// ---- validation helpers ---------------------------------------------------------
const str = (v: unknown, name: string, max = 200) => {
  if (typeof v !== 'string' || !v.trim()) throw new HttpError(`${name} is required.`);
  return v.trim().slice(0, max);
};
const optStr = (v: unknown, max = 500) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined);
const int = (v: unknown, name: string, min = 0, max = 1440) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw new HttpError(`${name} is invalid.`);
  return n;
};
const date = (v: unknown) => {
  if (typeof v !== 'string' || !isValidDate(v)) throw new HttpError('Date is invalid.');
  return v;
};
const client = (v: unknown) => {
  const c = (v ?? {}) as Record<string, unknown>;
  const name = str(c.name, 'Name', 80);
  const phone = str(c.phone, 'Phone', 30);
  if (name.length < 2) throw new HttpError('Please enter your name.');
  if (phone.replace(/\D/g, '').length < 9) throw new HttpError('Please enter a valid phone number.');
  const email = optStr(c.email, 120);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError('Please enter a valid email address.');
  return { name, phone, email };
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const readBody = async (c: Context): Promise<Record<string, any>> => {
  const b = await c.req.json().catch(() => ({}));
  return b && typeof b === 'object' ? (b as Record<string, any>) : {};
};
/** A list of treatment ids: an array, a comma-separated string, or a single serviceId. */
const serviceIdList = (v: unknown, single?: unknown): string[] => {
  const raw = Array.isArray(v) ? v : typeof v === 'string' ? v.split(',') : typeof single === 'string' ? [single] : [];
  const ids = raw.filter((x): x is string => typeof x === 'string' && x.trim() !== '').map((x) => x.trim().slice(0, 60));
  if (!ids.length || ids.length > 8) throw new HttpError('Please choose between 1 and 8 treatments.');
  return [...new Set(ids)];
};
const STATUSES: BookingStatus[] = ['confirmed', 'completed', 'cancelled', 'no_show'];

api.onError((err, c) => {
  if (err instanceof HttpError) return c.json({ error: err.message }, err.status);
  console.error(err);
  return c.json({ error: 'Something went wrong. Please try again.' }, 500);
});

api.use('*', csrf);

// ---- public ---------------------------------------------------------------------
api.get('/public', (c) => {
  const data = config.all();
  return c.json({ ...data, staff: data.staff.filter((s) => s.active) });
});

api.get('/public/slots', (c) => {
  const q = c.req.query();
  const day = date(q.date);
  const studioId = str(q.studioId, 'Studio');
  return c.json(
    availableSlots(config.all(), bookings.forDay(studioId, day), blocks.forDay(studioId, day), {
      studioId,
      serviceIds: serviceIdList(q.serviceIds, q.serviceId),
      date: day,
      staffId: q.staffId || 'any',
    }),
  );
});

api.post('/public/bookings', rateLimit('book', 20, 60 * 60_000), async (c) => {
  const body = await readBody(c);
  const req = {
    studioId: str(body.studioId, 'Studio'),
    serviceIds: serviceIdList(body.serviceIds, body.serviceId),
    staffId: typeof body.staffId === 'string' && body.staffId ? body.staffId : 'any',
    date: date(body.date),
    start: int(body.start, 'Time'),
  };
  const who = client(body.client);
  const booking = transaction(() => {
    const data = config.all();
    const combo = combineServices(data, req.serviceIds);
    if (!combo) throw new HttpError('One of those treatments is no longer available.', 409);
    const result = resolveBooking(data, bookings.forDay(req.studioId, req.date), blocks.forDay(req.studioId, req.date), req);
    if ('error' in result) throw new HttpError(result.error, 409);
    const b: Booking = {
      id: makeId(),
      ref: makeRef(),
      ...req,
      serviceId: combo.ids[0],
      serviceIds: combo.ids,
      staffId: result.staffId,
      end: req.start + combo.durationMin,
      client: who,
      notes: optStr(body.notes),
      price: combo.price,
      status: 'confirmed',
      source: 'online',
      createdAt: new Date().toISOString(),
    };
    bookings.insert(b);
    return b;
  });
  console.log(`[booking] ${booking.ref} ${booking.date} ${booking.start} ${booking.studioId}`);
  return c.json(booking, 201);
});

// ---- auth -----------------------------------------------------------------------
api.post('/auth/login', rateLimit('login', 10, 15 * 60_000), async (c) => {
  const body = await readBody(c);
  const user = login(c, String(body.email ?? ''), String(body.password ?? ''));
  if (!user) return c.json({ error: 'Incorrect email or password.' }, 401);
  return c.json(user);
});
api.post('/auth/logout', (c) => {
  logout(c);
  return c.body(null, 204);
});
api.get('/auth/me', (c) => {
  const email = currentAdmin(c);
  return c.json(email ? { email } : null);
});

// ---- admin ----------------------------------------------------------------------
const admin = new Hono();
admin.use('*', requireAdmin);

admin.get('/data', (c) => c.json(config.all()));

admin.get('/bookings', (c) => {
  const q = c.req.query();
  return c.json(bookings.list({ from: q.from, to: q.to, studioId: q.studioId, status: q.status, search: q.search?.slice(0, 60) }));
});

admin.post('/bookings', async (c) => {
  const body = await readBody(c);
  const req = {
    studioId: str(body.studioId, 'Studio'),
    serviceIds: serviceIdList(body.serviceIds, body.serviceId),
    staffId: str(body.staffId, 'Team member'),
    date: date(body.date),
    start: int(body.start, 'Time'),
  };
  const who = client(body.client);
  const booking = transaction(() => {
    const data = config.all();
    const result = resolveBooking(data, bookings.forDay(req.studioId, req.date), blocks.forDay(req.studioId, req.date), req, { ignoreRules: body.ignoreRules ?? true });
    if ('error' in result) throw new HttpError(result.error, 409);
    const combo = combineServices(data, req.serviceIds);
    if (!combo) throw new HttpError('Treatment not found.', 404);
    const b: Booking = {
      id: makeId(),
      ref: makeRef(),
      ...req,
      serviceId: combo.ids[0],
      serviceIds: combo.ids,
      staffId: result.staffId,
      end: req.start + combo.durationMin,
      client: who,
      notes: optStr(body.notes),
      price: body.price !== undefined ? int(body.price, 'Price', 0, 1_000_000) : combo.price,
      status: STATUSES.includes(body.status) ? body.status : 'confirmed',
      source: 'admin',
      createdAt: new Date().toISOString(),
    };
    bookings.insert(b);
    return b;
  });
  return c.json(booking, 201);
});

admin.patch('/bookings/:id', async (c) => {
  const body = await readBody(c);
  const updated = transaction(() => {
    const b = bookings.get(c.req.param('id'));
    if (!b) throw new HttpError('Booking not found.', 404);
    const moving = ['date', 'start', 'staffId', 'serviceIds', 'serviceId'].some((k) => body[k] !== undefined);
    if (moving) {
      const req = {
        studioId: b.studioId,
        serviceIds: body.serviceIds !== undefined || body.serviceId !== undefined ? serviceIdList(body.serviceIds, body.serviceId) : bookingServiceIds(b),
        staffId: body.staffId !== undefined ? str(body.staffId, 'Team member') : b.staffId,
        date: body.date !== undefined ? date(body.date) : b.date,
        start: body.start !== undefined ? int(body.start, 'Time') : b.start,
      };
      const data = config.all();
      const result = resolveBooking(data, bookings.forDay(req.studioId, req.date), blocks.forDay(req.studioId, req.date), req, { ignoreRules: true, ignoreBookingId: b.id });
      if ('error' in result) throw new HttpError(result.error, 409);
      const combo = combineServices(data, req.serviceIds);
      if (!combo) throw new HttpError('Treatment not found.', 404);
      Object.assign(b, req, { serviceId: combo.ids[0], serviceIds: combo.ids, staffId: result.staffId, end: req.start + combo.durationMin });
    }
    if (body.client) b.client = client({ ...b.client, ...body.client });
    if (body.notes !== undefined) b.notes = optStr(body.notes);
    if (body.price !== undefined) b.price = int(body.price, 'Price', 0, 1_000_000);
    if (body.status !== undefined) {
      if (!STATUSES.includes(body.status)) throw new HttpError('Status is invalid.');
      b.status = body.status;
    }
    bookings.update(b);
    return b;
  });
  return c.json(updated);
});

admin.get('/blocks', (c) => {
  const q = c.req.query();
  return c.json(blocks.list(date(q.from), date(q.to), q.studioId || undefined));
});
admin.post('/blocks', async (c) => {
  const body = await readBody(c);
  const block: Block = {
    id: makeId(),
    studioId: str(body.studioId, 'Studio'),
    staffId: typeof body.staffId === 'string' && body.staffId ? body.staffId : null,
    date: date(body.date),
    start: int(body.start, 'Start'),
    end: int(body.end, 'End'),
    reason: optStr(body.reason, 80) ?? '',
  };
  if (block.end <= block.start) throw new HttpError('End time must be after start time.');
  blocks.insert(block);
  return c.json(block, 201);
});
admin.delete('/blocks/:id', (c) => {
  blocks.remove(c.req.param('id'));
  return c.body(null, 204);
});

admin.put('/services', async (c) => {
  const b = await readBody(c);
  const service: Service = {
    id: optStr(b.id, 60) ?? makeId(),
    categoryId: str(b.categoryId, 'Category', 40),
    name: str(b.name, 'Name', 80),
    durationMin: int(b.durationMin, 'Duration', 5, 600),
    price: int(b.price, 'Price', 0, 1_000_000),
    priceFrom: Boolean(b.priceFrom),
    note: optStr(b.note, 30),
    active: Boolean(b.active),
    bookable: Boolean(b.bookable),
  };
  const list = config.all().services;
  const i = list.findIndex((s) => s.id === service.id);
  if (i >= 0) list[i] = service;
  else list.push(service);
  config.saveServices(list);
  return c.json(service);
});
admin.delete('/services/:id', (c) => {
  const id = c.req.param('id');
  let list = config.all().services;
  if (bookings.usesService(id)) list = list.map((s) => (s.id === id ? { ...s, active: false } : s));
  else list = list.filter((s) => s.id !== id);
  config.saveServices(list);
  return c.body(null, 204);
});

admin.put('/staff', async (c) => {
  const b = await readBody(c);
  const staff: Staff = {
    id: optStr(b.id, 60) ?? makeId(),
    name: str(b.name, 'Name', 80),
    role: optStr(b.role, 80) ?? '',
    studioId: str(b.studioId, 'Studio', 40),
    categories: Array.isArray(b.categories) ? b.categories.filter((x: unknown) => typeof x === 'string').slice(0, 20) : [],
    days: Array.isArray(b.days) ? b.days.map(Number).filter((d: number) => Number.isInteger(d) && d >= 0 && d <= 6) : [],
    color: /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : '#6e213f',
    active: Boolean(b.active),
  };
  const list = config.all().staff;
  const i = list.findIndex((s) => s.id === staff.id);
  if (i >= 0) list[i] = staff;
  else list.push(staff);
  config.saveStaff(list);
  return c.json(staff);
});

const hhmm = (v: unknown) => {
  if (typeof v !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) throw new HttpError('Opening hours are invalid.');
  return v;
};
admin.put('/studios', async (c) => {
  const b = await readBody(c);
  const list = config.all().studios;
  const i = list.findIndex((s) => s.id === b.id);
  if (i < 0) throw new HttpError('Studio not found.', 404);
  if (!Array.isArray(b.hours) || b.hours.length !== 7) throw new HttpError('Opening hours are invalid.');
  const studio: Studio = {
    ...list[i],
    name: str(b.name, 'Name', 80),
    region: optStr(b.region, 80) ?? '',
    address: str(b.address, 'Address', 200),
    phone: str(b.phone, 'Phone', 30),
    parking: optStr(b.parking, 200) ?? '',
    hours: b.hours.map((h: unknown) => {
      if (!h) return null;
      const { open, close } = h as { open: unknown; close: unknown };
      const o = hhmm(open);
      const cl = hhmm(close);
      if (cl <= o) throw new HttpError('Closing time must be after opening time.');
      return { open: o, close: cl };
    }),
  };
  list[i] = studio;
  config.saveStudios(list);
  return c.json(studio);
});

admin.put('/settings', async (c) => {
  const b = await readBody(c);
  const settings: Settings = {
    slotStepMin: int(b.slotStepMin, 'Slot length', 5, 120),
    leadTimeMin: int(b.leadTimeMin, 'Minimum notice', 0, 10_080),
    maxDaysAhead: int(b.maxDaysAhead, 'Booking window', 1, 365),
    policy: optStr(b.policy, 500) ?? '',
  };
  config.saveSettings(settings);
  return c.json(settings);
});

api.route('/admin', admin);
api.notFound((c) => c.json({ error: 'Not found.' }, 404));
api.get('/health', (c) => c.json({ ok: true, today: todaySast(), until: addDays(todaySast(), 1) }));

// ---- app --------------------------------------------------------------------------
app.use('*', secureHeaders({ crossOriginEmbedderPolicy: false }));
app.route('/api', api);

// Serve the built website (npm run build:live) from ./dist, with index.html as fallback.
const distDir = process.env.STATIC_DIR ?? './dist';
if (existsSync(distDir)) {
  const indexHtml = readFileSync(join(distDir, 'index.html'), 'utf8');
  app.use('/assets/*', async (c, next) => {
    await next();
    // Only Vite's hashed bundles are safe to cache forever.
    if (c.res.status === 200 && /-[\w-]{8}\.\w+$/.test(c.req.path)) c.res.headers.set('Cache-Control', 'public, max-age=31536000, immutable');
  });
  // The page itself must never be cached, so visitors always get the latest build after a redeploy.
  app.use('*', async (c, next) => {
    await next();
    if (c.res.headers.get('content-type')?.includes('text/html')) c.res.headers.set('Cache-Control', 'no-cache');
  });
  app.use('*', serveStatic({ root: distDir }));
  app.get('*', (c) => c.html(indexHtml));
}

const port = Number(process.env.PORT ?? 3000);
serve({ fetch: app.fetch, port }, () => console.log(`[server] Aurelia booking server on http://localhost:${port}`));
