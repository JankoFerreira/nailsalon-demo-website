import { useEffect, useState } from 'react';
import { api } from './index';
import type { PublicData } from './types';
import { seedData } from './seed';

let cache: PublicData | null = null;
const listeners = new Set<(d: PublicData) => void>();

export function refreshSalonData() {
  return api.getPublic().then((d) => {
    cache = d;
    listeners.forEach((l) => l(d));
    return d;
  });
}

/** Public salon data (studios, services, staff). Starts from the seed so the page renders instantly. */
export function useSalonData() {
  const [data, setData] = useState<PublicData>(() => cache ?? seedData());
  useEffect(() => {
    listeners.add(setData);
    if (!cache) refreshSalonData().catch(() => undefined);
    return () => {
      listeners.delete(setData);
    };
  }, []);
  return data;
}
