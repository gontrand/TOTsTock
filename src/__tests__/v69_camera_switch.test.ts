import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { isFrontCameraLabel, isFrontFacingStream } from '../utils/qrCodeHelper';

const read = (p: string) => fs.readFileSync(path.resolve(__dirname, '../../', p), 'utf8');

describe('v5.24.8 — changement de caméra', () => {
  it('reconnaît les caméras frontales', () => {
    expect(isFrontCameraLabel('camera2 1, facing front')).toBe(true);
    expect(isFrontCameraLabel('Caméra avant')).toBe(true);
    expect(isFrontCameraLabel('camera2 0, facing back')).toBe(false);
    expect(isFrontCameraLabel('')).toBe(false);
  });
  it('détecte un flux frontal via facingMode', () => {
    const mk = (facingMode?: string, label = ''): any => ({ getVideoTracks: () => [{ label, getSettings: () => ({ facingMode }) }] });
    expect(isFrontFacingStream(mk('user'))).toBe(true);
    expect(isFrontFacingStream(mk('environment'))).toBe(false);
    expect(isFrontFacingStream(null)).toBe(false);
  });
  it('le flux frontal n\'est plus réutilisé et le bouton part de la caméra active', () => {
    expect(read('src/utils/qrCodeHelper.ts')).toContain('!isFrontFacingStream(currentActiveStream)');
    expect(read('src/components/ScannerModal.tsx')).toContain('const base = activeIdx >= 0 ? activeIdx : selectedDeviceIndex;');
  });
});

describe('v5.25.0 — caméras arrière uniquement', () => {
  it('la caméra selfie est bloquée et le bouton de bascule selfie supprimé', () => {
    const helper = read('src/utils/qrCodeHelper.ts');
    expect(helper).toContain("const wantedFacing = 'environment'");
    expect(helper).toContain('REAR_CAMERA_UNAVAILABLE');
    const modal = read('src/components/ScannerModal.tsx');
    expect(modal).not.toContain('handleToggleFacing');
    expect(modal).toContain('!isFrontCameraLabel(d.label)');
  });
});
