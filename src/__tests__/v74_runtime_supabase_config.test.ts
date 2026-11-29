import { describe, it, expect, beforeEach, vi } from 'vitest';
import { getClientSupabase, setRuntimeSupabaseConfig } from '../services/clientSupabase';

// Environnement de test sans navigateur : petit localStorage de remplacement (comme sur mobile/Electron au démarrage)
const memory = new Map<string, string>();
const fakeStorage = {
  getItem: (k: string) => (memory.has(k) ? memory.get(k)! : null),
  setItem: (k: string, v: string) => void memory.set(k, String(v)),
  removeItem: (k: string) => void memory.delete(k),
  clear: () => memory.clear(),
  key: (i: number) => Array.from(memory.keys())[i] ?? null,
  get length() {
    return memory.size;
  },
};

describe('v5.27.2 — client Supabase sans argument (journal d’audit)', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', fakeStorage);
    memory.clear();
    setRuntimeSupabaseConfig('', '');
  });
  it('renvoie null sans configuration', () => {
    expect(getClientSupabase()).toBeNull();
  });
  it('utilise la configuration publiée par l’application quand le stockage local est vide ou chiffré', () => {
    setRuntimeSupabaseConfig('https://abcdefgh.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiYW5vbiJ9.sig');
    expect(getClientSupabase()).not.toBeNull();
  });
  it('ne contourne pas le refus d’une clé service_role', () => {
    setRuntimeSupabaseConfig('https://abcdefgh.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.sig');
    expect(getClientSupabase()).toBeNull();
  });
});
