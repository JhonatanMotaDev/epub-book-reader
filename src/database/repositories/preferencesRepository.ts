import { db } from '../db';
import type { ReaderPreferences } from '../../types';

const DEFAULT_PREFS: ReaderPreferences = {
  id: 'default',
  fontFamily: 'lora',
  fontSize: typeof window !== 'undefined' && window.innerWidth >= 1024 ? 20 : 18,
  theme: 'light',
};

export const preferencesRepository = {
  async get(): Promise<ReaderPreferences> {
    const stored = await db.preferences.get('default');
    return stored ?? DEFAULT_PREFS;
  },

  async save(prefs: Partial<Omit<ReaderPreferences, 'id'>>): Promise<ReaderPreferences> {
    const current = await this.get();
    const next: ReaderPreferences = { ...current, ...prefs, id: 'default' };
    await db.preferences.put(next);
    return next;
  },
};
