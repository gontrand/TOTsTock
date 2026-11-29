import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (p: string) => fs.readFileSync(path.resolve(__dirname, '../../', p), 'utf8');

describe('v5.27.0 — caméra rapide, tablette, animation de connexion', () => {
  it('rouvre directement la caméra arrière mémorisée et sort de la boucle si facingMode est ignoré', () => {
    const src = read('src/utils/qrCodeHelper.ts');
    expect(src).toContain('tot.camera.rearDeviceId.v1');
    expect(src).toContain('readRememberedRearDeviceId()');
    expect(src).toMatch(/facingMode est ignoré[\s\S]{0,200}break;/);
  });
  it('libère la caméra préchauffée non utilisée et à la fermeture de la page', () => {
    const src = read('src/utils/qrCodeHelper.ts');
    expect(src).toContain('PREWARM_UNCLAIMED_RELEASE_MS');
    expect(src).toContain("addEventListener('pagehide'");
  });
  it('utilise toute la largeur sur tablette', () => {
    expect(read('src/App.tsx')).toContain('max-w-[480px] sm:max-w-none');
    expect(read('src/components/BottomNav.tsx')).toContain('sm:max-w-none');
    expect(read('src/components/InventoryView.tsx')).toContain('sm:grid-cols-2 xl:grid-cols-3');
  });
  it('l\'écran de connexion bureau intègre l\'animation tapis roulant à cartons', () => {
    expect(read('src/components/DesktopLoginScreen.tsx')).toContain('<LoginConveyorAnimation />');
    const anim = read('src/components/LoginConveyorAnimation.tsx');
    expect(anim).toContain('prefers-reduced-motion');
    expect(anim).toContain('CardboardBox');
  });
});
