/** Shared booking types — used by the website, the admin dashboard and the server. */

export type DayHours = { open: string; close: string } | null; // "09:00" – "18:00", null = closed
export type WeekHours = DayHours[]; // index 0 = Sunday … 6 = Saturday

export type Studio = {
  id: string;
  name: string;
  region: string;
  address: string;
  phone: string;
  parking: string;
  hours: WeekHours;
};

export type Staff = {
  id: string;
  name: string;
  role: string;
  studioId: string;
  categories: string[]; // service category ids this person does
  days: number[]; // weekdays worked, 0 = Sunday
  color: string;
  active: boolean;
};

export type Service = {
  id: string;
  categoryId: string;
  name: string;
  durationMin: number;
  price: number; // rand
  priceFrom?: boolean;
  note?: string;
  active: boolean;
  bookable: boolean; // add-ons like nail art are shown but not booked on their own
};

export type BookingStatus = 'confirmed' | 'completed' | 'cancelled' | 'no_show';

export type Client = { name: string; phone: string; email?: string };

export type Booking = {
  id: string;
  ref: string; // short code shown to the client, e.g. AUR-4F7K
  studioId: string;
  staffId: string;
  serviceId: string; // first treatment (kept for older bookings)
  serviceIds?: string[]; // all treatments in this appointment, done back to back
  date: string; // YYYY-MM-DD (South African time)
  start: number; // minutes from midnight
  end: number;
  client: Client;
  notes?: string;
  price: number;
  status: BookingStatus;
  source: 'online' | 'admin';
  createdAt: string; // ISO
};

export type Block = {
  id: string;
  studioId: string;
  staffId: string | null; // null = whole studio
  date: string;
  start: number;
  end: number;
  reason: string;
};

export type Settings = {
  slotStepMin: number;
  leadTimeMin: number; // earliest bookable time from now
  maxDaysAhead: number;
  policy: string;
};

export type PublicData = {
  studios: Studio[];
  staff: Staff[]; // only active, safe fields
  services: Service[];
  settings: Settings;
};

export type Slot = { start: number; staffIds: string[] };

export type NewBookingInput = {
  studioId: string;
  serviceIds: string[];
  staffId: string | 'any';
  date: string;
  start: number;
  client: Client;
  notes?: string;
};

export type AdminData = PublicData & { staff: Staff[]; services: Service[] };

export type BookingQuery = { from?: string; to?: string; studioId?: string; status?: BookingStatus | 'all'; search?: string };
