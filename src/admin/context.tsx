import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, ApiError } from '../booking';
import { refreshSalonData } from '../booking/useSalonData';
import type { AdminData } from '../booking/types';

type Toast = { id: number; text: string; tone: 'ok' | 'error' };

type Ctx = {
  data: AdminData;
  reload: () => Promise<void>;
  studioId: string;
  setStudioId: (id: string) => void;
  toast: (text: string, tone?: Toast['tone']) => void;
  run: <T>(fn: () => Promise<T>, success?: string) => Promise<T | undefined>;
  version: number; // bumps after every change so lists refetch
  bump: () => void;
  onAuthLost: () => void;
};

const AdminCtx = createContext<Ctx | null>(null);

export function useAdmin() {
  const ctx = useContext(AdminCtx);
  if (!ctx) throw new Error('useAdmin outside provider');
  return ctx;
}

export function AdminProvider({ initial, onAuthLost, children }: { initial: AdminData; onAuthLost: () => void; children: ReactNode }) {
  const [data, setData] = useState(initial);
  const [studioId, setStudioIdState] = useState(() => {
    try {
      return localStorage.getItem('aurelia-admin-studio') ?? initial.studios[0].id;
    } catch {
      return initial.studios[0].id;
    }
  });
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [version, setVersion] = useState(0);

  const setStudioId = (id: string) => {
    setStudioIdState(id);
    try {
      localStorage.setItem('aurelia-admin-studio', id);
    } catch {
      /* ignore */
    }
  };

  const toast = useCallback((text: string, tone: Toast['tone'] = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
  }, []);

  const reload = useCallback(async () => {
    setData(await api.getAdminData());
    refreshSalonData().catch(() => undefined);
  }, []);

  const bump = useCallback(() => setVersion((v) => v + 1), []);

  const run = useCallback(
    async <T,>(fn: () => Promise<T>, success?: string) => {
      try {
        const result = await fn();
        if (success) toast(success);
        bump();
        return result;
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) onAuthLost();
        toast(err instanceof Error ? err.message : 'Something went wrong.', 'error');
        return undefined;
      }
    },
    [toast, bump, onAuthLost],
  );

  useEffect(() => {
    if (!data.studios.some((s) => s.id === studioId)) setStudioId(data.studios[0].id);
  }, [data.studios, studioId]);

  return (
    <AdminCtx.Provider value={{ data, reload, studioId, setStudioId, toast, run, version, bump, onAuthLost }}>
      {children}
      <div className="adm-toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`adm-toast adm-toast--${t.tone}`}>{t.text}</div>
        ))}
      </div>
    </AdminCtx.Provider>
  );
}

/** Converts a South African number to WhatsApp format (27…). */
export const waNumber = (phone: string) => {
  const digits = phone.replace(/\D/g, '');
  return digits.startsWith('0') ? `27${digits.slice(1)}` : digits;
};
