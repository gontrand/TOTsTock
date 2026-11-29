import { describe, it, expect, beforeEach } from 'vitest';
import { getClientSupabase, setRuntimeSupabaseConfig } from '../services/clientSupabase';

describe('v5.27.2 — client Supabase sans argument (journal d’audit)', () => {
  beforeEach(() => {
    try { localStorage.clear(); } catch { /* ignore */ }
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
