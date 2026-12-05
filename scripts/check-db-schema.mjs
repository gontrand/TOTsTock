#!/usr/bin/env node
/**
 * TOT Stock — Contrôle du schéma d'une instance Supabase réelle (v5.28.10).
 *
 * Compare les colonnes attendues (lues dans dist/install.sql : CREATE TABLE + ALTER TABLE … ADD COLUMN)
 * à celles exposées par l'instance (description OpenAPI de PostgREST, GET <URL>/rest/v1/).
 * Aucune dépendance. Lecture seule. Sort avec le code 1 s'il manque des colonnes.
 *
 * Usage :
 *   SUPABASE_URL=https://xxxx.supabase.co SUPABASE_KEY=<clé anon> node scripts/check-db-schema.mjs
 *   node scripts/check-db-schema.mjs --openapi fichier.json      (hors ligne, pour test)
 *   Options : --sql chemin/install.sql  --tables stk_products,stk_stock_levels  --json
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RESERVED = new Set(['primary', 'foreign', 'unique', 'constraint', 'check', 'like', 'exclude']);

/** Extrait { table: Set(colonnes) } d'un script SQL (tables du schéma public uniquement). */
export function parseExpectedColumns(sql) {
  const clean = sql.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
  const tables = new Map();
  const norm = (n) => n.replace(/^public\./i, '').replace(/"/g, '').toLowerCase();
  const add = (t, c) => {
    if (!tables.has(t)) tables.set(t, new Set());
    tables.get(t).add(c.toLowerCase());
  };

  const createRe = /create\s+table\s+(?:if\s+not\s+exists\s+)?((?:public\.)?"?[\w]+"?)\s*\(/gi;
  let m;
  while ((m = createRe.exec(clean))) {
    const table = norm(m[1]);
    let depth = 1;
    let i = createRe.lastIndex;
    const start = i;
    while (i < clean.length && depth > 0) {
      if (clean[i] === '(') depth++;
      else if (clean[i] === ')') depth--;
      i++;
    }
    const body = clean.slice(start, i - 1);
    let level = 0;
    let cur = '';
    const parts = [];
    for (const ch of body) {
      if (ch === '(') level++;
      if (ch === ')') level--;
      if (ch === ',' && level === 0) {
        parts.push(cur);
        cur = '';
      } else cur += ch;
    }
    parts.push(cur);
    for (const part of parts) {
      const first = part.trim().split(/\s+/)[0]?.replace(/"/g, '');
      if (first && !RESERVED.has(first.toLowerCase())) add(table, first);
    }
  }

  const alterRe = /alter\s+table\s+(?:if\s+exists\s+)?(?:only\s+)?((?:public\.)?"?[\w]+"?)\s+([^;]+);/gi;
  while ((m = alterRe.exec(clean))) {
    const table = norm(m[1]);
    const colRe = /add\s+column\s+(?:if\s+not\s+exists\s+)?"?(\w+)"?/gi;
    let c;
    while ((c = colRe.exec(m[2]))) add(table, c[1]);
  }
  return tables;
}

/** Extrait { table: Set(colonnes) } de la description OpenAPI (Swagger 2 ou OpenAPI 3) de PostgREST. */
export function parseOpenApiColumns(doc) {
  const out = new Map();
  const defs = doc?.definitions || doc?.components?.schemas || {};
  for (const [name, def] of Object.entries(defs)) {
    out.set(name.toLowerCase(), new Set(Object.keys(def?.properties || {}).map((k) => k.toLowerCase())));
  }
  return out;
}

export function diffSchema(expected, actual, onlyTables) {
  const report = [];
  for (const [table, cols] of expected) {
    if (onlyTables && !onlyTables.includes(table)) continue;
    if (!actual.has(table)) {
      // table absente de l'API : soit non créée, soit non exposée — à signaler seulement si on la cible explicitement
      if (onlyTables) report.push({ table, missingTable: true, missing: [...cols] });
      continue;
    }
    const have = actual.get(table);
    const missing = [...cols].filter((c) => !have.has(c));
    if (missing.length) report.push({ table, missingTable: false, missing });
  }
  return report;
}

async function main() {
  const args = process.argv.slice(2);
  const opt = (n) => {
    const i = args.indexOf(n);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const sqlPath = opt('--sql') || path.join(ROOT, 'dist', 'install.sql');
  const tablesArg = opt('--tables');
  const onlyTables = tablesArg ? tablesArg.split(',').map((t) => t.trim().toLowerCase()) : null;
  const asJson = args.includes('--json');

  if (!fs.existsSync(sqlPath)) {
    console.error(`SQL introuvable : ${sqlPath} (lancez d'abord : node scripts/build-sql.mjs)`);
    process.exit(2);
  }
  const expected = parseExpectedColumns(fs.readFileSync(sqlPath, 'utf8'));

  let doc;
  const file = opt('--openapi');
  if (file) {
    doc = JSON.parse(fs.readFileSync(file, 'utf8'));
  } else {
    const url = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
    const key = process.env.SUPABASE_KEY || '';
    if (!url || !key) {
      console.error('Définissez SUPABASE_URL et SUPABASE_KEY (clé anon), ou utilisez --openapi fichier.json');
      process.exit(2);
    }
    const res = await fetch(`${url}/rest/v1/`, { headers: { apikey: key, Authorization: `Bearer ${key}`, Accept: 'application/openapi+json' } });
    if (!res.ok) {
      console.error(`Instance injoignable ou clé refusée : HTTP ${res.status}`);
      process.exit(2);
    }
    doc = await res.json();
  }

  const actual = parseOpenApiColumns(doc);
  const report = diffSchema(expected, actual, onlyTables);
  const checked = [...expected.keys()].filter((t) => actual.has(t)).length;

  if (asJson) console.log(JSON.stringify({ checkedTables: checked, ok: report.length === 0, report }, null, 2));
  else if (report.length === 0) console.log(`✔ Schéma conforme : ${checked} table(s) contrôlée(s), aucune colonne manquante.`);
  else {
    console.log(`✖ Écarts de schéma (${report.length} table(s)) :`);
    for (const r of report) console.log(`  - ${r.table} : ${r.missingTable ? 'table absente' : 'colonnes absentes'} → ${r.missing.join(', ')}`);
    console.log('\nCorrectif : exécutez dist/install.sql (ou l\'étape 26) dans l\'éditeur SQL, puis : NOTIFY pgrst, \'reload schema\';');
  }
  process.exit(report.length ? 1 : 0);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(String(e?.message || e));
    process.exit(2);
  });
}
