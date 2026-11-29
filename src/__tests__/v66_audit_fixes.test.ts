import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { APP_VERSION } from '../appVersion';

const read = (p: string) => fs.readFileSync(path.resolve(__dirname, '../../', p), 'utf8');

describe('v5.24.5 — correctifs d\'audit', () => {
  it('deleteDepot attend la confirmation serveur avant de modifier l\'état local', () => {
    const src = read('src/context/AppContext.tsx');
    const i = src.indexOf('await deleteDepotFromSupabase(');
    expect(i).toBeGreaterThan(-1);
    expect(src.indexOf('setDepots', i)).toBeGreaterThan(i);
  });
  it('deleteDepotFromSupabase vérifie que la ligne a réellement disparu', () => {
    const src = read('src/services/clientSupabase.ts');
    const body = src.slice(src.indexOf('export async function deleteDepotFromSupabase'));
    expect(body).toMatch(/select/i);
    expect(body).toMatch(/success:\s*false/);
  });
  it('le détachement de dépôt avec contenu est supprimé', () => {
    expect(read('src/components/DepotDeleteDialog.tsx')).not.toMatch(/'detach'/);
  });
  it('étape 24 : plus de GRANT global au rôle anon', () => {
    const sql = read('supabase-client/24_perm_only_policies.sql');
    expect(sql).not.toMatch(/GRANT\s+SELECT\s+ON\s+ALL\s+TABLES[^;]*TO\s+anon/i);
    expect(sql).not.toMatch(/GRANT\s+EXECUTE\s+ON\s+ALL\s+FUNCTIONS[^;]*TO\s+anon/i);
    expect(sql).toMatch(/REVOKE ALL ON ALL TABLES\s+IN SCHEMA public FROM anon/i);
  });
  it('README annonce la version courante', () => {
    const readme = read('README.md');
    expect(readme).toContain(`version ${APP_VERSION}`);
    expect(readme).not.toContain('5.5.0');
  });
});
