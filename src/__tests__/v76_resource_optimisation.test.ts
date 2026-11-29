import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { setInactivityRemaining, getInactivityRemaining } from '../services/inactivityRemainingStore';

const read = (p: string) => fs.readFileSync(path.resolve(__dirname, '../../', p), 'utf8');

describe('v5.27.4 — économie de données, batterie et mémoire', () => {
  it('le compte à rebours d’inactivité passe par un store externe, pas par un état re-rendu chaque seconde', () => {
    setInactivityRemaining(120);
    expect(getInactivityRemaining()).toBe(120);
    const ctx = read('src/context/AppContext.tsx');
    expect(ctx).toContain('setInactivityRemaining(seconds)');
    expect(ctx).toMatch(/Math\.abs\(seconds - lastPublishedInactivityRef\.current\) >= 60/);
    expect(read('src/components/ProfileModal.tsx')).toContain('useInactivityRemaining()');
    expect(read('src/desktop/pages/DesktopSettingsPage.tsx')).toContain('useInactivityRemaining()');
  });
  it('les relectures périodiques de transferts et de postes d’impression mobiles se mettent en pause en arrière-plan', () => {
    expect(read('src/context/AppContext.tsx')).toMatch(/visibleInterval\(\(\) => \{\s*refreshTransfers\(\)/);
    expect(read('src/components/ScannerPickingMode.tsx')).toContain('visibleInterval(refreshPrintStations, 15000)');
    expect(read('src/utils/visibleInterval.ts')).toContain("document.visibilityState === 'visible'");
  });
  it('le poste d’impression PC continue de relever ses travaux (pas de pause en arrière-plan)', () => {
    expect(read('src/desktop/pages/DesktopPrintStationPage.tsx')).toContain('setInterval(refreshStationAndJobs, 8000)');
  });
  it('pas de chargement différé des écrans : le découpage du paquet faisait échouer la création des clients Supabase', () => {
    for (const f of ['src/App.tsx', 'src/desktop/DesktopWorkspace.tsx', 'src/desktop/DesktopShell.tsx', 'src/components/PlusMenuView.tsx']) {
      const src = read(f);
      expect(src).not.toContain('lazyNamed');
      expect(src).not.toContain('lazyModal');
      expect(src).not.toContain('React.lazy');
    }
  });
  it('le scanner et la caméra restent chargés d’emblée', () => {
    const app = read('src/App.tsx');
    expect(app).toContain("import { ScannerModal } from './components/ScannerModal';");
    expect(app).toContain("import { ScannerPickingMode } from './components/ScannerPickingMode';");
  });
  it('le temps réel ignore les tables de journaux pour ne pas relancer de synchronisation', () => {
    const ctx = read('src/context/AppContext.tsx');
    expect(ctx).toContain('REALTIME_IGNORED_TABLES.has(payload.table)');
    for (const t of ['auditLogs', 'loginLogs', 'mailLog', 'printJobs']) expect(ctx).toContain(`TABLES.${t},`);
    expect(ctx).not.toMatch(/REALTIME_IGNORED_TABLES[\s\S]{0,300}TABLES\.(products|stockLevels|movements)\b/);
  });
  it('le logo est allégé', () => {
    expect(fs.statSync(path.resolve(__dirname, '../../public/logo.png')).size).toBeLessThan(100_000);
  });
});
