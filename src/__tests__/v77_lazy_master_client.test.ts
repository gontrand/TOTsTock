import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (p: string) => fs.readFileSync(path.resolve(__dirname, '../../', p), 'utf8');

describe('v5.27.6 — démarrage : client Éditeur créé à la demande', () => {
  it('ne crée plus le client Éditeur à l’import du module', () => {
    const src = read('src/services/masterSupabase.ts');
    expect(src).not.toMatch(/^export const masterSupabase\s*=\s*createClient\(/m);
    expect(src).toContain('export function getMasterSupabase()');
    expect(src).toContain('new Proxy(');
  });
  it('aucun client Supabase n’est créé au niveau d’un module', () => {
    const walk = (d: string, out: string[] = []): string[] => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, e.name);
        if (e.isDirectory()) {
          if (e.name !== '__tests__') walk(p, out);
        } else if (/\.(ts|tsx)$/.test(e.name)) out.push(p);
      }
      return out;
    };
    const root = path.resolve(__dirname, '..');
    const offenders = walk(root).filter((f) => /^(export )?(const|let|var) \w+(: \w+)? = createClient\(/m.test(fs.readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });
});
