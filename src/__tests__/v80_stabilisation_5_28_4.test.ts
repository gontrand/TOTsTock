import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { APP_VERSION } from '../appVersion';

const ROOT = path.resolve(__dirname, '../..');
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

describe('v5.28.4 — stabilisation : dépôts hors connexion, traçabilité, guide d\'installation', () => {
  it('deleteDepot refuse toute suppression/migration sans client Supabase, avant de toucher à l\'état local', () => {
    const ctx = read('src/context/AppContext.tsx');
    const start = ctx.indexOf('const deleteDepot = useCallback');
    const body = ctx.slice(start, ctx.indexOf('const toggleDepotStatus = useCallback'));
    const refuse = body.indexOf('if (!client) {');
    expect(refuse).toBeGreaterThan(-1);
    expect(refuse).toBeLessThan(body.indexOf('migrateDepotContentOnSupabase'));
    expect(refuse).toBeLessThan(body.indexOf('setStockLevels('));
    expect(refuse).toBeLessThan(body.indexOf('setDepots('));
  });

  it('migrate_depot_content ne réécrit pas stk_movements et documente la règle de traçabilité', () => {
    const sql = read('supabase-client/25_bulk_delete_and_depot_migration.sql');
    const fn = sql.slice(sql.indexOf('CREATE OR REPLACE FUNCTION public.migrate_depot_content'));
    const code = fn.split(/\r?\n/).filter((l) => !/^\s*--/.test(l)).join('\n');
    expect(code).not.toMatch(/UPDATE\s+public\.stk_movements/i);
    expect(sql).toContain('COMMENT ON FUNCTION public.migrate_depot_content');
    expect(sql).toContain('conserve le dépôt d');
  });

  it('INSTALL.md annonce la version courante, les scripts 00 à 25 et les règles de rôles/dépôts', () => {
    const md = read('supabase-client/INSTALL.md');
    expect(md).toContain(`App ${APP_VERSION}`);
    expect(md).not.toMatch(/v58 \/ App 5\.16\.0/);
    expect(md).toContain('`00` à `25`');
    expect(md).toContain('25_bulk_delete_and_depot_migration.sql');
    expect(md).toContain('24_perm_only_policies.sql');
    expect(md).not.toContain('EXPECTED_SCHEMA_VERSION = 2.2.0');
    expect(md).toContain('Rôles de départ et permissions');
    expect(md).toContain('réécrit');
  });

  it('la boîte de dialogue de suppression rappelle que l\'historique garde le dépôt d\'origine', () => {
    expect(read('src/components/DepotDeleteDialog.tsx')).toContain('conserve le dépôt d’origine');
  });
});
