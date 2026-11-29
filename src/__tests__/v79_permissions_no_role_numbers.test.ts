import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { canUserReplaceSupabaseKey } from '../services/clientSupabase';
import { MENU_PERMISSION_GROUPS } from '../data/permissionMatrix';

const ROOT = path.resolve(__dirname, '../..');
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const stripSqlComments = (sql: string) =>
  sql
    .split(/\r?\n/)
    .filter((l) => !/^\s*--/.test(l))
    .join('\n');

describe('v5.28.0 — 100 % permissions : plus de numéros de rôle codés en dur (hors rôle 0)', () => {
  it('canUserReplaceSupabaseKey repose sur perm_admin_level (ou *), pas sur les numéros 1/2', () => {
    expect(canUserReplaceSupabaseKey({ role_id: 0 })).toBe(true);
    expect(canUserReplaceSupabaseKey({ role_id: 1 })).toBe(false);
    expect(canUserReplaceSupabaseKey({ role_id: 1, permissions: ['perm_admin_level'] })).toBe(true);
    expect(canUserReplaceSupabaseKey({ role_id: 13, permissions: ['*'] })).toBe(true);
    expect(canUserReplaceSupabaseKey({ role_id: 5, permissions: ['perm_manage_users'] })).toBe(false);
    expect(canUserReplaceSupabaseKey(null)).toBe(false);
  });

  it('les sources SQL ne comparent plus un rôle à une liste de numéros (hors rôle 0)', () => {
    const dir = path.join(ROOT, 'supabase-client');
    const offenders: string[] = [];
    for (const name of fs.readdirSync(dir)) {
      if (!name.endsWith('.sql')) continue;
      const sql = stripSqlComments(fs.readFileSync(path.join(dir, name), 'utf8'));
      if (/role[a-z_()]*\s*(NOT\s+)?(IN\s*\(\s*[0-9]|(=|<>|!=|<=|>=|<|>)\s*[1-9]\b)/i.test(sql.replace(/(^|\n)[^\n]*(INSERT|VALUES|DEFAULT [0-9]|WHERE id)[^\n]*/gi, '$1'))) {
        offenders.push(name);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('is_administrator() et is_active_admin() s\'appuient sur perm_admin_level', () => {
    for (const f of ['supabase-client/02_rls_hardening.sql', 'supabase-client/04_mouvements_et_depots_vehicules.sql']) {
      expect(read(f)).toContain("public.current_user_has_perm('perm_admin_level')");
    }
    expect(read('supabase-client/07_app_compat.sql')).toContain("'perm_admin_level' = ANY(r.permissions)");
  });

  it('les Edge Functions n\'identifient plus un rôle par son numéro (sauf le rôle 0)', () => {
    const handler = read('supabase/functions/_shared/adminUsersHandler.ts');
    expect(handler).not.toMatch(/role_id\)\s*===\s*8/);
    expect(handler).not.toMatch(/targetRoleId\s*!==\s*4/);
    expect(handler).toContain("callerPerms.includes('perm_admin_level')");
    const mail = read('supabase/functions/_shared/sendReportEmailHandler.ts');
    expect(mail).toMatch(/MAIL_ADMIN_ROLE_IDS\s*=\s*\[0\]\s*as const/);
  });

  it('plus de contrôle role_id <= 2 / === 2 dans les écrans et services', () => {
    for (const f of [
      'src/components/DepotsModal.tsx',
      'src/components/MaterialOrdersModal.tsx',
      'src/services/desktopOrdersMovementsLogic.ts',
      'src/context/AppContext.tsx',
      'src/components/UsersRolesModal.tsx',
    ]) {
      const src = read(f);
      expect(/role_id\)?\s*(<=|<)\s*[1-9]/.test(src)).toBe(false);
      expect(/role_id\)?\s*===\s*[2-9]\b/.test(src)).toBe(false);
    }
    expect(read('src/services/licenseService.ts')).not.toMatch(/roleId\s*>\s*1/);
  });

  it('perm_orders_manage est déclarée dans la matrice (assignable) et donnée au rôle Magasinier', () => {
    const keys = MENU_PERMISSION_GROUPS.flatMap((g: any) => g.buttons.map((p: any) => p.key));
    expect(keys).toContain('perm_orders_manage');
    expect(read('src/data/initialData.ts')).toContain("'perm_orders_manage'");
    expect(read('supabase-client/24_perm_only_policies.sql')).toContain("'perm_orders_manage'");
  });

  it('deleteRole refuse un rôle encore attribué et restaure la liste si le serveur refuse', () => {
    const ctx = read('src/context/AppContext.tsx');
    expect(ctx).toContain('users.some((u) => Number(u.role_id) === Number(id))');
    expect(ctx).toContain('setRoles(previousRoles)');
  });
});
