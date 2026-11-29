import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { getAdminResetPreflightError } from '../services/passwordResetService';

describe('v5.24.4 — envoi de code depuis le menu Utilisateurs', () => {
  const ok = { name: 'A', email: 'a@b.com', is_blocked: false, auth_user_id: 'u1' };
  it('compte valide : aucun blocage', () => {
    expect(getAdminResetPreflightError(ok)).toBeNull();
  });
  it('sans e-mail / e-mail invalide', () => {
    expect(getAdminResetPreflightError({ ...ok, email: '' })).toMatch(/adresse e-mail/);
    expect(getAdminResetPreflightError({ ...ok, email: 'a@b' })).toMatch(/invalide|e-mail/);
  });
  it('compte bloqué', () => {
    expect(getAdminResetPreflightError({ ...ok, is_blocked: true })).toMatch(/bloqué/);
  });
  it('sans compte d’authentification', () => {
    expect(getAdminResetPreflightError({ ...ok, auth_user_id: undefined })).toMatch(/authentification/);
  });
  it('les deux écrans utilisent le contrôle et un message honnête', () => {
    for (const f of ['src/components/UsersRolesModal.tsx', 'src/desktop/pages/DesktopSettingsPage.tsx']) {
      const s = readFileSync(f, 'utf8');
      expect(s).toContain('getAdminResetPreflightError(u)');
      expect(s).toContain('ADMIN_RESET_SENT_HINT');
    }
  });
});
