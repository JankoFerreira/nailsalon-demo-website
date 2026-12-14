import type { AdminData, Block, Booking, BookingQuery, BookingStatus, NewBookingInput, PublicData, Service, Settings, Slot, Staff, Studio } from './types';

export type AdminBookingInput = NewBookingInput & { price?: number; status?: BookingStatus; ignoreRules?: boolean };

export interface SalonApi {
  mode: 'demo' | 'live';
  // public
  getPublic(): Promise<PublicData>;
  getSlots(q: { studioId: string; serviceIds: string[]; date: string; staffId: string | 'any' }): Promise<Slot[]>;
  createBooking(input: NewBookingInput): Promise<Booking>;
  // admin
  login(email: string, password: string): Promise<{ email: string }>;
  logout(): Promise<void>;
  me(): Promise<{ email: string } | null>;
  getAdminData(): Promise<AdminData>;
  listBookings(q: BookingQuery): Promise<Booking[]>;
  adminCreateBooking(input: AdminBookingInput): Promise<Booking>;
  updateBooking(id: string, patch: Partial<AdminBookingInput> & { status?: BookingStatus }): Promise<Booking>;
  listBlocks(q: { from: string; to: string; studioId?: string }): Promise<Block[]>;
  createBlock(input: Omit<Block, 'id'>): Promise<Block>;
  deleteBlock(id: string): Promise<void>;
  saveService(service: Service): Promise<Service>;
  deleteService(id: string): Promise<void>;
  saveStaff(staff: Staff): Promise<Staff>;
  saveStudio(studio: Studio): Promise<Studio>;
  saveSettings(settings: Settings): Promise<Settings>;
  resetDemo?(): Promise<void>;
}

export class ApiError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}
