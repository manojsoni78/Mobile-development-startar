import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState, useCallback } from 'react';

const KEY = 'favourite_quotes_v1';

export interface FavQuote {
  id: string;
  personality_id: string;
  personality_name: string;
  text: string;
  saved_at: number;
}

async function readAll(): Promise<FavQuote[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return [];
  try { return JSON.parse(raw) as FavQuote[]; } catch { return []; }
}

async function writeAll(favs: FavQuote[]) {
  await AsyncStorage.setItem(KEY, JSON.stringify(favs));
}

export async function toggleFav(q: Omit<FavQuote, 'saved_at'>): Promise<boolean> {
  const all = await readAll();
  const idx = all.findIndex(f => f.id === q.id);
  if (idx >= 0) {
    all.splice(idx, 1);
    await writeAll(all);
    return false;
  }
  all.unshift({ ...q, saved_at: Date.now() });
  await writeAll(all);
  return true;
}

export async function isFav(quoteId: string): Promise<boolean> {
  const all = await readAll();
  return all.some(f => f.id === quoteId);
}

export async function listFavs(): Promise<FavQuote[]> {
  return await readAll();
}

// Hook to reactively read favourites
export function useFavourites() {
  const [favs, setFavs] = useState<FavQuote[]>([]);
  const reload = useCallback(async () => setFavs(await readAll()), []);
  useEffect(() => { reload(); }, [reload]);
  return { favs, reload };
}
