import type { SalonApi } from './api';
import { ApiError } from './api';
import type { Block, Booking, PublicData } from './types';
import { demoBookings, seedData } from './seed';
import { availableSlots, bookingServiceIds, combineServices, makeId, makeRef, resolveBooking } from './slots';
import { addDays, isValidDate, todaySast } from './time';

/**
 * Demo mode: the whole salon lives in this browser's localStorage, so the
 * GitHub Pages demo works with no server. Each visitor gets their own copy.
 */

const KEY = 'aurelia-demo-v1';
const SESSION = 'aurelia-demo-session';
export const DEMO_LOGIN = { email: 'demo@aurelia.co.za', password: 'demo1234' };

type Store = { data: PublicData; bookings: Booking[]; blocks: Block[]; seededOn: string };

function fresh(): Store {
  const data = seedData();
  const today = todaySast();
  return {
    data,
    bookings: demoBookings(data),
    blocks: [
      { id: makeId(), studioId: 'kloof', staffId: null, date: addDays(today, 3), start: 13 * 60, end: 14 * 60, reason: 'Team training' },
    ],
    seededOn: today,
  };
}

function load(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const store = JSON.parse(raw) as Store;
      // Re-seed weekly so the demo calendar always looks current.
      if (store.seededOn >= addDays(todaySast(), -7)) return store;
    }
  } catch {
    /* ignore */
  }
  const store = fresh();
  save(store);
  return store;
}

function save(store: Store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    /* storage full or blocked: keep working in memory */
  }
}

const wait = <T,>(value: T) => new Promise<T>((resolve) => setTimeout(() => resolve(value), 120));
const clone = <T,>(v: T): T => structuredClone(v);

function requireAdmin() {
  let ok = false;
  try {
    ok = sessionStorage.getItem(SESSION) === DEMO_LOGIN.email;
  } catch {
    ok = false;
  }
  if (!ok) throw new ApiError('Please sign in again.', 401);
}

function validateClient(name: string, phone: string) {
  if (name.trim().length < 2) throw new ApiError('Please enter your name.');
  if (phone.replace(/\D/g, '').length < 9) throw new ApiError('Please enter a valid phone number.');
}

export const localApi: SalonApi = {
  mode: 'demo',

  async getPublic() {
    const { data } = load();
    return wait(clone({ ...data, staff: data.staff.filter((s) => s.active) }));
  },

  async getSlots(q) {
    const s = load();
    if (!isValidDate(q.date)) return wait([]);
    return wait(availableSlots(s.data, s.bookings, s.blocks, q));
  },

  async createBooking(input) {
    const s = load();
    validateClient(input.client.name, input.client.phone);
    const combo = combineServices(s.data, input.serviceIds);
    if (!combo) throw new ApiError('Please choose at least one treatment.');
    const result = resolveBooking(s.data, s.bookings, s.blocks, { ...input, serviceIds: combo.ids });
    if ('error' in result) throw new ApiError(result.error, 409);
    const booking: Booking = {
      id: makeId(),
      ref: makeRef(),
      studioId: input.studioId,
      staffId: result.staffId,
      serviceId: combo.ids[0],
      serviceIds: combo.ids,
      date: input.date,
      start: input.start,
      end: input.start + combo.durationMin,
      client: { name: input.client.name.trim(), phone: input.client.phone.trim(), email: input.client.email?.trim() || undefined },
      notes: input.notes?.trim() || undefined,
      price: combo.price,
      status: 'confirmed',
      source: 'online',
      createdAt: new Date().toISOString(),
    };
    s.bookings.push(booking);
    save(s);
    return wait(clone(booking));
  },

  async login(email, password) {
    if (email.trim().toLowerCase() !== DEMO_LOGIN.email || password !== DEMO_LOGIN.password) {
      throw new ApiError('Incorrect email or password.', 401);
    }
    sessionStorage.setItem(SESSION, DEMO_LOGIN.email);
    return wait({ email: DEMO_LOGIN.email });
  },
  async logout() {
    sessionStorage.removeItem(SESSION);
  },
  async me() {
    try {
      return sessionStorage.getItem(SESSION) ? { email: DEMO_LOGIN.email } : null;
    } catch {
      return null;
    }
  },

  async getAdminData() {
    requireAdmin();
    return wait(clone(load().data));
  },

  async listBookings(q) {
    requireAdmin();
    const term = q.search?.trim().toLowerCase();
    const list = load().bookings.filter(
      (b) =>
        (!q.from || b.date >= q.from) &&
        (!q.to || b.date <= q.to) &&
        (!q.studioId || b.studioId === q.studioId) &&
        (!q.status || q.status === 'all' || b.status === q.status) &&
        (!term || b.client.name.toLowerCase().includes(term) || b.client.phone.replace(/\s/g, '').includes(term.replace(/\s/g, '')) || b.ref.toLowerCase().includes(term)),
    );
    list.sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start);
    return wait(clone(list));
  },

  async adminCreateBooking(input) {
    requireAdmin();
    const s = load();
    validateClient(input.client.name, input.client.phone);
    const combo = combineServices(s.data, input.serviceIds);
    if (!combo) throw new ApiError('Choose at least one treatment.');
    const result = resolveBooking(s.data, s.bookings, s.blocks, { ...input, serviceIds: combo.ids }, { ignoreRules: input.ignoreRules ?? true });
    if ('error' in result) throw new ApiError(result.error, 409);
    const booking: Booking = {
      id: makeId(),
      ref: makeRef(),
      studioId: input.studioId,
      staffId: result.staffId,
      serviceId: combo.ids[0],
      serviceIds: combo.ids,
      date: input.date,
      start: input.start,
      end: input.start + combo.durationMin,
      client: { ...input.client, email: input.client.email || undefined },
      notes: input.notes || undefined,
      price: input.price ?? combo.price,
      status: input.status ?? 'confirmed',
      source: 'admin',
      createdAt: new Date().toISOString(),
    };
    s.bookings.push(booking);
    save(s);
    return wait(clone(booking));
  },

  async updateBooking(id, patch) {
    requireAdmin();
    const s = load();
    const booking = s.bookings.find((b) => b.id === id);
    if (!booking) throw new ApiError('Booking not found.', 404);
    const moving =
      patch.date !== undefined || patch.start !== undefined || patch.staffId !== undefined || patch.serviceIds !== undefined;
    if (moving) {
      const req = {
        studioId: patch.studioId ?? booking.studioId,
        serviceIds: patch.serviceIds ?? bookingServiceIds(booking),
        staffId: patch.staffId ?? booking.staffId,
        date: patch.date ?? booking.date,
        start: patch.start ?? booking.start,
      };
      const result = resolveBooking(s.data, s.bookings, s.blocks, req, { ignoreRules: true, ignoreBookingId: id });
      if ('error' in result) throw new ApiError(result.error, 409);
      const combo = combineServices(s.data, req.serviceIds);
      if (!combo) throw new ApiError('Choose at least one treatment.');
      Object.assign(booking, req, { serviceId: combo.ids[0], serviceIds: combo.ids, staffId: result.staffId, end: req.start + combo.durationMin });
    }
    if (patch.client) booking.client = { ...booking.client, ...patch.client };
    if (patch.notes !== undefined) booking.notes = patch.notes || undefined;
    if (patch.price !== undefined) booking.price = patch.price;
    if (patch.status) booking.status = patch.status;
    save(s);
    return wait(clone(booking));
  },

  async listBlocks(q) {
    requireAdmin();
    return wait(clone(load().blocks.filter((b) => b.date >= q.from && b.date <= q.to && (!q.studioId || b.studioId === q.studioId))));
  },
  async createBlock(input) {
    requireAdmin();
    if (input.end <= input.start) throw new ApiError('End time must be after start time.');
    const s = load();
    const block = { ...input, id: makeId() };
    s.blocks.push(block);
    save(s);
    return wait(clone(block));
  },
  async deleteBlock(id) {
    requireAdmin();
    const s = load();
    s.blocks = s.blocks.filter((b) => b.id !== id);
    save(s);
  },

  async saveService(service) {
    requireAdmin();
    const s = load();
    const i = s.data.services.findIndex((x) => x.id === service.id);
    if (i >= 0) s.data.services[i] = service;
    else s.data.services.push({ ...service, id: service.id || makeId() });
    save(s);
    return wait(clone(service));
  },
  async deleteService(id) {
    requireAdmin();
    const s = load();
    if (s.bookings.some((b) => bookingServiceIds(b).includes(id))) {
      const svc = s.data.services.find((x) => x.id === id);
      if (svc) svc.active = false; // keep history intact
    } else {
      s.data.services = s.data.services.filter((x) => x.id !== id);
    }
    save(s);
  },
  async saveStaff(staff) {
    requireAdmin();
    const s = load();
    const i = s.data.staff.findIndex((x) => x.id === staff.id);
    if (i >= 0) s.data.staff[i] = staff;
    else s.data.staff.push({ ...staff, id: staff.id || makeId() });
    save(s);
    return wait(clone(staff));
  },
  async saveStudio(studio) {
    requireAdmin();
    const s = load();
    const i = s.data.studios.findIndex((x) => x.id === studio.id);
    if (i < 0) throw new ApiError('Studio not found.', 404);
    s.data.studios[i] = studio;
    save(s);
    return wait(clone(studio));
  },
  async saveSettings(settings) {
    requireAdmin();
    const s = load();
    s.data.settings = settings;
    save(s);
    return wait(clone(settings));
  },
  async resetDemo() {
    save(fresh());
  },
};
