import type { Block, Booking, PublicData, Service, Slot, Staff, Studio } from './types';
import { addDays, nowSast, toMinutes, weekday } from './time';

type Busy = { start: number; end: number };

const overlaps = (a: Busy, b: Busy) => a.start < b.end && b.start < a.end;

/** All treatments in a booking (older bookings only have serviceId). */
export const bookingServiceIds = (b: Pick<Booking, 'serviceId' | 'serviceIds'>) => (b.serviceIds?.length ? b.serviceIds : [b.serviceId]);

/** Names of a booking's treatments, joined for display. */
export const bookingServiceNames = (data: Pick<PublicData, 'services'>, b: Pick<Booking, 'serviceId' | 'serviceIds'>) =>
  bookingServiceIds(b)
    .map((id) => data.services.find((s) => s.id === id)?.name ?? 'Removed treatment')
    .join(' + ');

/** Several treatments done back to back: total time, total price and the skills needed. */
export function combineServices(data: Pick<PublicData, 'services'>, ids: string[]) {
  const unique = [...new Set(ids)];
  const services = unique.map((id) => data.services.find((s) => s.id === id)).filter((s): s is Service => Boolean(s));
  if (!services.length || services.length !== unique.length) return null;
  return {
    services,
    ids: unique,
    durationMin: services.reduce((t, s) => t + s.durationMin, 0),
    price: services.reduce((t, s) => t + s.price, 0),
    priceFrom: services.some((s) => s.priceFrom),
    categories: [...new Set(services.map((s) => s.categoryId))],
  };
}

/** Staff at a studio who can do every selected treatment on this date. */
export function eligibleStaff(data: Pick<PublicData, 'staff'>, studio: Studio, categories: string[], date: string): Staff[] {
  const day = weekday(date);
  return data.staff.filter(
    (s) => s.active && s.studioId === studio.id && categories.every((c) => s.categories.includes(c)) && s.days.includes(day),
  );
}

/** Opening window for a studio on a date, or null if closed. */
export function openingWindow(studio: Studio, date: string): Busy | null {
  const hours = studio.hours[weekday(date)];
  if (!hours) return null;
  return { start: toMinutes(hours.open), end: toMinutes(hours.close) };
}

export function busyFor(staffId: string, studioId: string, date: string, bookings: Booking[], blocks: Block[]): Busy[] {
  const busy: Busy[] = [];
  for (const b of bookings) {
    if (b.date === date && b.staffId === staffId && b.status !== 'cancelled') busy.push(b);
  }
  for (const bl of blocks) {
    if (bl.date === date && bl.studioId === studioId && (bl.staffId === null || bl.staffId === staffId)) busy.push(bl);
  }
  return busy;
}

/**
 * Every start time on `date` where the service fits for at least one eligible staff member.
 * `staffId` limits it to one person. Past times and times inside the lead time are excluded.
 */
export function availableSlots(
  data: PublicData,
  bookings: Booking[],
  blocks: Block[],
  opts: { studioId: string; serviceIds: string[]; date: string; staffId?: string | 'any' },
): Slot[] {
  const studio = data.studios.find((s) => s.id === opts.studioId);
  const combo = combineServices(data, opts.serviceIds);
  if (!studio || !combo || combo.services.some((s) => !s.active || !s.bookable)) return [];

  const { date: today, minutes: nowMin } = nowSast();
  if (opts.date < today || opts.date > addDays(today, data.settings.maxDaysAhead)) return [];

  const window = openingWindow(studio, opts.date);
  if (!window) return [];

  let staff = eligibleStaff(data, studio, combo.categories, opts.date);
  if (opts.staffId && opts.staffId !== 'any') staff = staff.filter((s) => s.id === opts.staffId);
  if (!staff.length) return [];

  const earliest = opts.date === today ? nowMin + data.settings.leadTimeMin : 0;
  const step = data.settings.slotStepMin;
  const busyByStaff = new Map(staff.map((s) => [s.id, busyFor(s.id, studio.id, opts.date, bookings, blocks)]));

  const slots: Slot[] = [];
  for (let start = window.start; start + combo.durationMin <= window.end; start += step) {
    if (start < earliest) continue;
    const candidate = { start, end: start + combo.durationMin };
    const free = staff.filter((s) => !busyByStaff.get(s.id)!.some((b) => overlaps(b, candidate)));
    if (free.length) slots.push({ start, staffIds: free.map((s) => s.id) });
  }
  return slots;
}

/** Checks one exact booking request and returns the staff member to assign, or an error message. */
export function resolveBooking(
  data: PublicData,
  bookings: Booking[],
  blocks: Block[],
  req: { studioId: string; serviceIds: string[]; date: string; start: number; staffId: string | 'any' },
  opts: { ignoreRules?: boolean; ignoreBookingId?: string } = {},
): { staffId: string } | { error: string } {
  const pool = opts.ignoreBookingId ? bookings.filter((b) => b.id !== opts.ignoreBookingId) : bookings;
  if (!opts.ignoreRules) {
    const slot = availableSlots(data, pool, blocks, req).find((s) => s.start === req.start);
    if (!slot) return { error: 'Sorry, that time has just been taken. Please choose another slot.' };
    // Spread work evenly: pick the free person with the fewest bookings that day.
    const load = (id: string) => pool.filter((b) => b.date === req.date && b.staffId === id && b.status !== 'cancelled').length;
    const staffId = req.staffId !== 'any' ? req.staffId : [...slot.staffIds].sort((a, b) => load(a) - load(b))[0];
    return { staffId };
  }
  // Admin override: only refuse true clashes for that person.
  const combo = combineServices(data, req.serviceIds);
  if (!combo || req.staffId === 'any') return { error: 'Choose a treatment and a team member.' };
  const candidate = { start: req.start, end: req.start + combo.durationMin };
  const clash = busyFor(req.staffId, req.studioId, req.date, pool, blocks).some((b) => overlaps(b, candidate));
  return clash ? { error: 'That team member is already busy at this time.' } : { staffId: req.staffId };
}

export function makeRef() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let ref = '';
  for (let i = 0; i < 5; i++) ref += chars[Math.floor(Math.random() * chars.length)];
  return `AUR-${ref}`;
}

export const makeId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
