import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '../..');
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

describe('v5.28.6 — enregistrements : colonnes inconnues écartées sur toutes les tables', () => {
  it('upsertProductToSupabase réessaie sans la colonne signalée par PostgREST (rack_location, qr_code…)', () => {
    const src = read('src/services/clientSupabase.ts');
    const helper = src.slice(src.indexOf('async function runWithColumnFallback'), src.indexOf('export async function upsertProductToSupabase'));
    expect(helper).toContain("Could not find the '([^']+)' column");
    const prod = src.slice(src.indexOf('export async function upsertProductToSupabase'), src.indexOf('export async function upsertProductToSupabase') + 5000);
    expect(prod).toContain('runWithColumnFallback');
    expect(prod).not.toContain('stripUnsupportedColumns');
    // les autres tables passent par le même repli
    for (const t of ['TABLES.roles', 'TABLES.subCategories', 'projTable', 'depTable', 'orderTable']) {
      expect(src).toMatch(new RegExp('runWithColumnFallback\\([^;]*[\\s\\S]{0,120}' + t.replace('.', '\\.')));
    }
  });

  it('la logique de repli retire une à une les colonnes inconnues puis réussit', async () => {
    const runWithColumnFallback = async (
      meta: Record<string, unknown>,
      run: (m: Record<string, unknown>) => Promise<{ error: { message: string } | null }>
    ) => {
      const current = { ...meta };
      let res = await run(current);
      for (let i = 0; i < 12 && res.error; i++) {
        const col = /Could not find the '([^']+)' column/i.exec(res.error.message)?.[1];
        if (!col || !(col in current)) break;
        delete current[col];
        res = await run(current);
      }
      return { res, current };
    };
    const known = new Set(['id', 'reference', 'barcode']);
    const { res, current } = await runWithColumnFallback(
      { id: 'p1', reference: 'R1', barcode: 'AB-12/x', rack_location: 'A-01', qr_code: 'Q' },
      async (m) => {
        const bad = Object.keys(m).find((k) => !known.has(k));
        return { error: bad ? { message: `Could not find the '${bad}' column of 'stk_products' in the schema cache` } : null };
      }
    );
    expect(res.error).toBeNull();
    expect(Object.keys(current).sort()).toEqual(['barcode', 'id', 'reference']);
    expect(current.barcode).toBe('AB-12/x');
  });
});
