import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { runWithColumnFallback, DROPPABLE_PRODUCT_COLUMNS } from '../services/clientSupabase';

const ROOT = path.resolve(__dirname, '../..');
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const missing = (col: string) => ({ message: `Could not find the '${col}' column of 'stk_products' in the schema cache`, code: 'PGRST204' });

// Simule une table qui n'a que les colonnes `known`
const fakeTable = (known: string[]) => async (m: Record<string, unknown>) => {
  const bad = Object.keys(m).find((k) => !known.includes(k));
  return { error: bad ? missing(bad) : null } as { error: any };
};

describe('v5.28.9 — repli de colonnes : liste blanche, jamais de perte silencieuse', () => {
  it('liste blanche limitée à qr_code et rack_location', () => {
    expect([...DROPPABLE_PRODUCT_COLUMNS].sort()).toEqual(['qr_code', 'rack_location']);
  });

  it('écarte qr_code et rack_location (avec trace) puis réussit', async () => {
    const dropped: string[] = [];
    const sent: Record<string, unknown>[] = [];
    const res = await runWithColumnFallback(
      { id: 'p1', reference: 'R1', barcode: 'AB_12-x', qr_code: 'Q', rack_location: 'A-01' },
      async (m) => {
        sent.push(m);
        return fakeTable(['id', 'reference', 'barcode'])(m);
      },
      { droppable: DROPPABLE_PRODUCT_COLUMNS, dropped }
    );
    expect(res.error).toBeNull();
    expect(dropped.sort()).toEqual(['qr_code', 'rack_location']);
    expect(Object.keys(sent[sent.length - 1]).sort()).toEqual(['barcode', 'id', 'reference']);
  });

  it('une colonne métier inconnue (ex. unit_price) fait ÉCHOUER l’écriture, sans rien écarter', async () => {
    const dropped: string[] = [];
    let calls = 0;
    const res = await runWithColumnFallback(
      { id: 'p1', reference: 'R1', unit_price: 12, qr_code: 'Q' },
      async (m) => {
        calls++;
        return fakeTable(['id', 'reference', 'qr_code'])(m);
      },
      { droppable: DROPPABLE_PRODUCT_COLUMNS, dropped }
    );
    expect(res.error).not.toBeNull();
    expect(res.error.message).toContain("Could not find the 'unit_price' column");
    expect(res.error.message).toContain('install.sql');
    expect(res.error.message).toContain('Rien n\'a été enregistré');
    expect(res.error.code).toBe('PGRST204');
    expect(dropped).toEqual([]);
    expect(calls).toBe(1);
  });

  it('sans liste blanche (autres tables), aucune colonne n’est jamais écartée', async () => {
    let calls = 0;
    const res = await runWithColumnFallback({ id: 1, name: 'x' }, async (m) => {
      calls++;
      return fakeTable(['id'])(m);
    });
    expect(res.error).not.toBeNull();
    expect(calls).toBe(1);
  });

  it('gère aussi les lots (import en masse) et signale l’avertissement à l’utilisateur', () => {
    const src = read('src/services/clientSupabase.ts');
    expect(src).toContain('warning?: string');
    expect(src).toContain('droppable: DROPPABLE_PRODUCT_COLUMNS');
    expect(read('src/context/AppContext.tsx')).toContain('if (res.warning) alert(res.warning);');
  });

  it('étape SQL 26 : colonnes qr_code et rack_location, idempotente, déclarée dans build-sql et INSTALL.md', () => {
    const sql = read('supabase-client/26_products_missing_columns.sql');
    expect(sql).toContain('ADD COLUMN IF NOT EXISTS qr_code TEXT');
    expect(sql).toContain('ADD COLUMN IF NOT EXISTS rack_location TEXT');
    expect(sql).toContain("NOTIFY pgrst, 'reload schema'");
    expect(read('scripts/build-sql.mjs')).toContain('26_products_missing_columns.sql');
    expect(read('supabase-client/INSTALL.md')).toContain('26_products_missing_columns.sql');
    expect(read('dist/install.sql')).toContain('ADD COLUMN IF NOT EXISTS rack_location TEXT');
  });
});
