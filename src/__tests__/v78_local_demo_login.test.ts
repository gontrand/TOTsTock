import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const ctx = fs.readFileSync(path.resolve(__dirname, '../../src/context/AppContext.tsx'), 'utf8');

describe('v5.27.8 — compte démo en mode local', () => {
  it('le compte démo n’est accepté en local que sans base Supabase liée', () => {
    const i = ctx.indexOf("// Compte démo en mode local");
    expect(i).toBeGreaterThan(0);
    const block = ctx.slice(i, i + 900);
    expect(block).toContain('!getClientSupabase(supabaseUrl, supabaseKey)');
    expect(block).toContain("cleanInput === 'admin@tot-stock.app'");
    expect(block).toContain('passwordOrPin === LOCAL_DEMO_ADMIN_PASSWORD');
  });
  it('utilise le même mot de passe que le bouton démo (variable de build ou admin1234)', () => {
    expect(ctx).toMatch(/LOCAL_DEMO_ADMIN_PASSWORD =\s*\(import\.meta\.env\.VITE_BOOTSTRAP_ADMIN_PASSWORD[^)]*\)\?\.trim\(\) \|\| 'admin1234'/);
  });
  it('le chemin avec base Supabase garde la règle « aucun vrai administrateur »', () => {
    expect(ctx).toContain('const isDemoSuperAdmin =');
    expect(ctx).toMatch(/isDemoSuperAdmin =\s*!realAdminExists/);
  });
});
