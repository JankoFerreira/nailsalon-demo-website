import { useEffect, useState } from 'react';
import { api } from '../booking';
import type { Block, Booking, BookingQuery } from '../booking/types';
import { useAdmin } from './context';

export function useBookings(q: BookingQuery) {
  const { version, onAuthLost } = useAdmin();
  const [list, setList] = useState<Booking[] | null>(null);
  const key = JSON.stringify(q);
  useEffect(() => {
    let live = true;
    api
      .listBookings(q)
      .then((r) => live && setList(r))
      .catch((e) => {
        if (e?.status === 401) onAuthLost();
        if (live) setList([]);
      });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version]);
  return list;
}

export function useBlocks(q: { from: string; to: string; studioId?: string }) {
  const { version } = useAdmin();
  const [list, setList] = useState<Block[]>([]);
  const key = JSON.stringify(q);
  useEffect(() => {
    let live = true;
    api.listBlocks(q).then((r) => live && setList(r)).catch(() => live && setList([]));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version]);
  return list;
}
