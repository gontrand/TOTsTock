import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { createFrameDecoder } from '../utils/qrCodeHelper';

const read = (p: string) => fs.readFileSync(path.resolve(__dirname, '../../', p), 'utf8');
const fakeVideo: any = { readyState: 4, videoWidth: 1280, videoHeight: 720 };

describe('v5.24.7 — stabilité du scan', () => {
  it('confirme un code 1D par deux lectures identiques, accepte un QR immédiatement', async () => {
    const seq = [
      { rawValue: '3760001234567', format: 'ean_13' },
      { rawValue: '3760001234567', format: 'ean_13' },
      { rawValue: 'QR-1', format: 'qr_code' },
    ];
    let i = 0;
    const dec = createFrameDecoder({ detect: async () => [seq[i++]] });
    const wait = () => new Promise((r) => setTimeout(r, 300));
    expect(await dec.decode(fakeVideo, {} as any)).toBeNull();
    await wait();
    expect(await dec.decode(fakeVideo, {} as any)).toBe('3760001234567');
    await wait();
    expect(await dec.decode(fakeVideo, {} as any)).toBe('QR-1');
  });
  it('limite la cadence de lecture', async () => {
    let calls = 0;
    const dec = createFrameDecoder({ detect: async () => { calls++; return []; } });
    const c: any = { getContext: () => null, width: 0, height: 0 };
    for (let k = 0; k < 5; k++) await dec.decode(fakeVideo, c);
    expect(calls).toBe(1);
  });
  it('tous les scanners utilisent le décodeur partagé', () => {
    for (const f of ['ScannerModal', 'ScannerPickingMode', 'OrdersPreparationModal', 'InventoryAuditModal', 'ProductFormModal', 'MaterialOrdersModal']) {
      expect(read(`src/components/${f}.tsx`)).toContain('createFrameDecoder(');
    }
  });
  it('le QR de configuration est lisible (M, sans logo, grande taille)', () => {
    const src = read('src/components/QrConfigGenModal.tsx');
    expect(src).toContain("errorCorrectionLevel: 'M'");
    expect(src).toContain('withLogo: false');
    expect(src).toContain('size: 720');
  });
});
