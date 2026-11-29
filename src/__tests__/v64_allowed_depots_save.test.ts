import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolveAllowedDepotsOnSave } from '../utils/userPerms';

describe('v5.24.3 — enregistrement des dépôts autorisés', () => {
  it('liste explicite : renvoyée telle quelle', () => {
    expect(resolveAllowedDepotsOnSave({ allDepots: false, selected: ['A'], original: [], callerRoleId: 11 })).toEqual(['A']);
  });
  it('super admin coche « tous » : ["*"]', () => {
    expect(resolveAllowedDepotsOnSave({ allDepots: true, selected: [], original: [], callerRoleId: 0 })).toEqual(['*']);
  });
  it('admin non super, cible implicite (liste vide) : ne tente pas d’attribuer "*"', () => {
    expect(resolveAllowedDepotsOnSave({ allDepots: true, selected: [], original: [], callerRoleId: 11 })).toEqual([]);
    expect(resolveAllowedDepotsOnSave({ allDepots: true, selected: [], original: null, callerRoleId: 11 })).toEqual([]);
  });
  it('admin non super, cible déjà "*" : conserve "*"', () => {
    expect(resolveAllowedDepotsOnSave({ allDepots: true, selected: [], original: ['*'], callerRoleId: 11 })).toEqual(['*']);
  });
  it('les deux formulaires utilisent le helper', () => {
    for (const f of ['src/components/UsersRolesModal.tsx', 'src/desktop/pages/DesktopSettingsPage.tsx']) {
      expect(readFileSync(f, 'utf8')).toContain('resolveAllowedDepotsOnSave({');
    }
  });
});
