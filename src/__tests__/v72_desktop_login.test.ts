import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (p: string) => fs.readFileSync(path.resolve(__dirname, '../../', p), 'utf8');

describe('v5.26.1 — écran de connexion bureau', () => {
  it('App affiche l\'écran bureau pleine largeur quand non connecté en mode desktop', () => {
    const app = read('src/App.tsx');
    expect(app).toContain("layoutMode === 'desktop' && !currentUser && !isBlockedByCompat");
    expect(app).toContain('<DesktopLoginScreen />');
  });
  it('l\'écran bureau réutilise la carte de connexion et ses modales', () => {
    const src = read('src/components/DesktopLoginScreen.tsx');
    expect(src).toContain('<LoginWelcomeScreen embedded />');
    expect(src).toContain('<Header />');
    expect(read('src/App.tsx')).toMatch(/DesktopLoginScreen \/>[\s\S]{0,200}LoginModal/);
  });
});
