import type { SalonApi } from './api';
import { createHttpApi } from './httpApi';
import { localApi } from './localApi';

/**
 * VITE_API_URL set  → live mode against the server (e.g. "/api").
 * VITE_API_URL empty → demo mode in the browser (GitHub Pages).
 */
const apiUrl = import.meta.env.VITE_API_URL as string | undefined;

export const api: SalonApi = apiUrl ? createHttpApi(apiUrl) : localApi;
export { ApiError } from './api';
