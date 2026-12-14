import type { SalonApi } from './api';
import { ApiError } from './api';

/** Live mode: talks to the Aurelia server (see /server). */
export function createHttpApi(baseUrl: string): SalonApi {
  const base = baseUrl.replace(/\/$/, '');

  async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
    const res = await fetch(`${base}${path}`, {
      ...init,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'aurelia', ...(init.headers ?? {}) },
    });
    if (res.status === 204) return undefined as T;
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new ApiError(body.error ?? 'Something went wrong. Please try again.', res.status);
    return body as T;
  }
  const qs = (q: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    Object.entries(q).forEach(([k, v]) => v && p.set(k, v));
    const s = p.toString();
    return s ? `?${s}` : '';
  };
  const send = (method: string, body?: unknown): RequestInit => ({ method, body: body === undefined ? undefined : JSON.stringify(body) });

  return {
    mode: 'live',
    getPublic: () => call('/public'),
    getSlots: (q) => call(`/public/slots${qs({ ...q, serviceIds: q.serviceIds.join(',') })}`),
    createBooking: (input) => call('/public/bookings', send('POST', input)),
    login: (email, password) => call('/auth/login', send('POST', { email, password })),
    logout: () => call('/auth/logout', send('POST')),
    me: () => call<{ email: string } | null>('/auth/me').catch(() => null),
    getAdminData: () => call('/admin/data'),
    listBookings: (q) => call(`/admin/bookings${qs(q as Record<string, string | undefined>)}`),
    adminCreateBooking: (input) => call('/admin/bookings', send('POST', input)),
    updateBooking: (id, patch) => call(`/admin/bookings/${id}`, send('PATCH', patch)),
    listBlocks: (q) => call(`/admin/blocks${qs(q)}`),
    createBlock: (input) => call('/admin/blocks', send('POST', input)),
    deleteBlock: (id) => call(`/admin/blocks/${id}`, send('DELETE')),
    saveService: (service) => call('/admin/services', send('PUT', service)),
    deleteService: (id) => call(`/admin/services/${id}`, send('DELETE')),
    saveStaff: (staff) => call('/admin/staff', send('PUT', staff)),
    saveStudio: (studio) => call('/admin/studios', send('PUT', studio)),
    saveSettings: (settings) => call('/admin/settings', send('PUT', settings)),
  };
}
