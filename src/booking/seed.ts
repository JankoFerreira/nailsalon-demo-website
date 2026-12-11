import type { Booking, PublicData, Service, Staff, Studio } from './types';
import { addDays, todaySast } from './time';
import { makeId, makeRef } from './slots';

/** Starting data for a new salon. The server copies it into the database on first run. */

const weekdays = (open: string, close: string, weekendOpen: string, weekendClose: string) => [
  { open: weekendOpen, close: weekendClose },
  { open, close },
  { open, close },
  { open, close },
  { open, close },
  { open, close },
  { open: weekendOpen, close: weekendClose },
];

export const seedStudios: Studio[] = [
  {
    id: 'kloof',
    name: 'Kloof Street',
    region: 'Cape Town',
    address: '18 Palm Lane, Kloof Street, Gardens, Cape Town 8001',
    phone: '+27 21 300 0418',
    parking: 'Secure street parking and a paid lot on Kloof Street.',
    hours: weekdays('09:00', '18:00', '09:00', '16:00'),
  },
  {
    id: 'ballito',
    name: 'Ballito',
    region: 'KwaZulu-Natal',
    address: '7 Coral House, Compensation Beach Road, Ballito 4420',
    phone: '+27 32 946 1278',
    parking: 'Free on-site parking in front of Coral House.',
    hours: weekdays('09:30', '18:30', '09:00', '17:00'),
  },
];

export const seedStaff: Staff[] = [
  { id: 'naledi', name: 'Naledi Mokoena', role: 'Founder · Lash artist', studioId: 'kloof', categories: ['lashes', 'brows'], days: [1, 2, 3, 4, 5], color: '#6e213f', active: true },
  { id: 'jade', name: 'Jade Williams', role: 'Senior nail technician', studioId: 'kloof', categories: ['nails', 'extras'], days: [1, 2, 3, 4, 5, 6], color: '#b0789c', active: true },
  { id: 'aisha', name: 'Aisha Patel', role: 'Brow & lash therapist', studioId: 'kloof', categories: ['lashes', 'brows', 'extras'], days: [0, 2, 3, 4, 5, 6], color: '#c29a5b', active: true },
  { id: 'lerato', name: 'Lerato Dube', role: 'Nail technician', studioId: 'kloof', categories: ['nails'], days: [0, 1, 3, 5, 6], color: '#5d7d8f', active: true },
  { id: 'megan', name: 'Megan Naidoo', role: 'Studio lead · Lashes', studioId: 'ballito', categories: ['lashes', 'brows', 'extras'], days: [1, 2, 3, 4, 5, 6], color: '#7a3b5e', active: true },
  { id: 'zanele', name: 'Zanele Khumalo', role: 'Nail technician', studioId: 'ballito', categories: ['nails', 'extras'], days: [0, 1, 2, 4, 5, 6], color: '#a3866a', active: true },
];

const svc = (id: string, categoryId: string, name: string, durationMin: number, price: number, extra: Partial<Service> = {}): Service => ({
  id, categoryId, name, durationMin, price, active: true, bookable: true, ...extra,
});

export const seedServices: Service[] = [
  svc('gel-overlay', 'nails', 'Gel overlay', 75, 610),
  svc('builder-gel', 'nails', 'Builder gel (BIAB)', 75, 560, { note: 'Most booked' }),
  svc('acrylic-set', 'nails', 'Acrylic full set', 90, 620),
  svc('gel-toes', 'nails', 'Gel toes', 45, 380),
  svc('pedicure', 'nails', 'Signature pedicure', 60, 520),
  svc('nail-art', 'nails', 'Nail art (add to any set)', 15, 60, { priceFrom: true, bookable: false }),
  svc('lash-classic', 'lashes', 'Classic full set', 90, 780),
  svc('lash-hybrid', 'lashes', 'Hybrid full set', 105, 880, { note: 'Most booked' }),
  svc('lash-volume', 'lashes', 'Volume full set', 120, 980),
  svc('lash-lift', 'lashes', 'Lash lift & tint', 60, 520),
  svc('lash-infill', 'lashes', 'Infill (2–3 weeks)', 60, 420, { priceFrom: true }),
  svc('brow-shape', 'brows', 'Brow shape & tint', 45, 340),
  svc('brow-lami', 'brows', 'Brow lamination', 60, 560, { note: 'Most booked' }),
  svc('brow-henna', 'brows', 'Henna brows', 60, 480),
  svc('lami-lift', 'brows', 'Lamination + lash lift', 105, 980),
  svc('lash-bath', 'extras', 'Lash bath & brush', 15, 90),
  svc('brow-tidy', 'extras', 'Express brow tidy', 20, 180),
  svc('paraffin', 'extras', 'Paraffin hand ritual', 20, 250),
  svc('event-glow', 'extras', 'Event glow package', 30, 290),
];

export const seedSettings = {
  slotStepMin: 15,
  leadTimeMin: 120,
  maxDaysAhead: 60,
  policy: 'Free changes up to 24 hours before your appointment. Late cancellations and no-shows may be charged.',
};

export const seedData = (): PublicData => ({
  studios: structuredClone(seedStudios),
  staff: structuredClone(seedStaff),
  services: structuredClone(seedServices),
  settings: { ...seedSettings },
});

/** A believable week of bookings so the demo dashboard isn't empty. */
export function demoBookings(data: PublicData): Booking[] {
  const names = [
    ['Zinhle Mthembu', '082 555 0141'], ['Megan van Wyk', '083 555 0192'], ['Thato Radebe', '071 555 0133'],
    ['Leah Peters', '084 555 0177'], ['Priya Naicker', '072 555 0115'], ['Carmen Jacobs', '076 555 0168'],
    ['Ayanda Sithole', '079 555 0124'], ['Chloé Martin', '082 555 0109'], ['Nomsa Zulu', '073 555 0186'],
    ['Kayla Botha', '061 555 0152'], ['Fatima Davids', '074 555 0198'], ['Emma Fourie', '081 555 0137'],
  ];
  const today = todaySast();
  const out: Booking[] = [];
  let n = 0;
  for (let d = -6; d <= 9; d++) {
    const date = addDays(today, d);
    for (const staff of data.staff) {
      const studio = data.studios.find((s) => s.id === staff.studioId)!;
      const hours = studio.hours[new Date(`${date}T00:00:00Z`).getUTCDay()];
      if (!hours || !staff.days.includes(new Date(`${date}T00:00:00Z`).getUTCDay())) continue;
      const services = data.services.filter((s) => s.bookable && staff.categories.includes(s.categoryId));
      let t = Number(hours.open.slice(0, 2)) * 60 + Number(hours.open.slice(3)) + ((n * 30) % 90);
      const close = Number(hours.close.slice(0, 2)) * 60 + Number(hours.close.slice(3));
      const perDay = 2 + ((n + d + 9) % 3);
      for (let i = 0; i < perDay; i++) {
        const service = services[(n * 7 + i * 3) % services.length];
        if (t + service.durationMin > close) break;
        const [name, phone] = names[n % names.length];
        const past = d < 0 || (d === 0 && i === 0);
        out.push({
          id: makeId(),
          ref: makeRef(),
          studioId: studio.id,
          staffId: staff.id,
          serviceId: service.id,
          date,
          start: t,
          end: t + service.durationMin,
          client: { name, phone, email: `${name.split(' ')[0].toLowerCase()}@example.com` },
          price: service.price,
          status: past ? (n % 11 === 0 ? 'no_show' : 'completed') : n % 13 === 0 ? 'cancelled' : 'confirmed',
          source: n % 4 === 0 ? 'admin' : 'online',
          createdAt: new Date(Date.now() - (10 - d) * 86_400_000).toISOString(),
        });
        t += service.durationMin + 15 + ((n * 15) % 60);
        n++;
      }
    }
  }
  return out;
}
