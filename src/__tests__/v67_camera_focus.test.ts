import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getFocusAdvancedConstraints } from '../utils/qrCodeHelper';

const read = (p: string) => fs.readFileSync(path.resolve(__dirname, '../../', p), 'utf8');

describe('v5.24.6 — focus caméra', () => {
  it('active autofocus continu et zoom léger quand supportés', () => {
    const track: any = { getCapabilities: () => ({ focusMode: ['manual', 'continuous'], exposureMode: ['continuous'], zoom: { min: 1, max: 4 } }) };
    expect(getFocusAdvancedConstraints(track)).toEqual({ focusMode: 'continuous', exposureMode: 'continuous', zoom: 1.5 });
  });
  it('ne plante pas sans capacités', () => {
    expect(getFocusAdvancedConstraints({} as any)).toEqual({});
    expect(getFocusAdvancedConstraints(null)).toEqual({});
  });
  it('le flux Full HD et le tap-to-focus sont câblés', () => {
    const src = read('src/utils/qrCodeHelper.ts');
    expect(src).toContain('width: { ideal: 1920 }');
    expect(src).toContain('enableTapToFocus(video)');
  });
});
