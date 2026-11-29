import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getZoomInfo, setCameraZoom } from '../utils/qrCodeHelper';

const read = (p: string) => fs.readFileSync(path.resolve(__dirname, '../../', p), 'utf8');

function mkStream(zoom: any, applied: any[], settings: any = { zoom: 1 }): any {
  const track = {
    getCapabilities: () => (zoom ? { zoom } : {}),
    getSettings: () => settings,
    applyConstraints: async (c: any) => { applied.push(c); },
  };
  return { getVideoTracks: () => [track] };
}

describe('v5.26.0 — zoom caméra pour petites étiquettes', () => {
  it('lit la plage de zoom, null si non supporté', () => {
    expect(getZoomInfo(mkStream(undefined, []))).toBeNull();
    expect(getZoomInfo(mkStream({ min: 1, max: 5, step: 0.1 }, []))).toEqual({ min: 1, max: 5, step: 0.1, value: 1 });
  });
  it('borne le zoom et conserve la lampe torche', async () => {
    const applied: any[] = [];
    const st = mkStream({ min: 1, max: 4, step: 0.1 }, applied, { zoom: 1, torch: true });
    expect(await setCameraZoom(st, 9)).toBe(4);
    expect(applied[0]).toEqual({ advanced: [{ zoom: 4, torch: true }] });
    expect(await setCameraZoom(st, 0.2)).toBe(1);
  });
  it('le contrôle de zoom est présent dans tous les écrans de scan', () => {
    for (const f of ['ScannerModal', 'ScannerPickingMode', 'OrdersPreparationModal', 'InventoryAuditModal', 'ProductFormModal', 'MaterialOrdersModal'])
      expect(read(`src/components/${f}.tsx`)).toContain('<CameraZoomControl');
    expect(read('src/utils/qrCodeHelper.ts')).toContain('enablePinchZoom(video)');
  });
});
