import type { Product, StockMovement, SubCategory } from '../types';

/**
 * Analyse des coûts par chantier (v5.28.10).
 *
 * Les coûts viennent des mouvements de stock rattachés au chantier (`site_number` = numéro de chantier) :
 *  - une SORTIE (OUT) compte en dépense ;
 *  - une ENTRÉE (IN) rattachée au même chantier (retour en stock) est déduite ;
 *  - inventaires, transferts et le pseudo-chantier « CATALOGUE » sont ignorés.
 * Les commandes ne sont pas ajoutées : leur retrait génère déjà des sorties (aucun double comptage).
 */

export interface ProjectCostFilter {
  /** ISO ou yyyy-mm-dd, inclusif */
  from?: string | null;
  /** ISO ou yyyy-mm-dd, inclusif (jusqu'à la fin de la journée) */
  to?: string | null;
}

export interface CostLine {
  key: string;
  label: string;
  amount: number;
  quantity: number;
}

export interface ProjectCostResult {
  projectNumber: string;
  total: number;
  spent: number;
  returned: number;
  movementCount: number;
  distinctItems: number;
  byArticle: CostLine[];
  byCategory: CostLine[];
  byMonth: CostLine[];
  byUser: CostLine[];
  byDepot: CostLine[];
  /** Références sorties sans prix connu (comptées pour 0 €) */
  missingPrice: string[];
  rows: CostRow[];
}

export interface CostRow {
  date: string;
  type: 'OUT' | 'IN';
  reference: string;
  label: string;
  category: string;
  depot: string;
  user: string;
  quantity: number;
  signedAmount: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

function norm(v: unknown): string {
  return String(v ?? '').trim().toLowerCase();
}

function movementKind(m: StockMovement): 'OUT' | 'IN' | null {
  const t = String(m.type || m.movement_type || '').toUpperCase();
  if (t === 'INVENTORY' || t === 'TRANSFER') return null;
  const mt = String(m.movement_type || m.type || '').toUpperCase();
  if (mt === 'OUT') return 'OUT';
  if (mt === 'IN') return 'IN';
  return null;
}

function startOf(d?: string | null): number | null {
  if (!d) return null;
  const t = Date.parse(d.length <= 10 ? `${d}T00:00:00` : d);
  return Number.isFinite(t) ? t : null;
}
function endOf(d?: string | null): number | null {
  if (!d) return null;
  const t = Date.parse(d.length <= 10 ? `${d}T23:59:59.999` : d);
  return Number.isFinite(t) ? t : null;
}

function addTo(map: Map<string, CostLine>, key: string, label: string, amount: number, quantity: number) {
  const cur = map.get(key);
  if (cur) {
    cur.amount += amount;
    cur.quantity += quantity;
  } else {
    map.set(key, { key, label, amount, quantity });
  }
}

function finish(map: Map<string, CostLine>, byAmountDesc = true): CostLine[] {
  const arr = Array.from(map.values()).map((l) => ({ ...l, amount: round2(l.amount) }));
  return byAmountDesc ? arr.sort((a, b) => b.amount - a.amount) : arr.sort((a, b) => a.key.localeCompare(b.key));
}

export function computeProjectCosts(params: {
  projectNumber: string;
  movements: StockMovement[];
  products: Product[];
  subCategories?: SubCategory[];
  filter?: ProjectCostFilter;
}): ProjectCostResult {
  const { projectNumber, movements, products, subCategories = [], filter } = params;
  const target = norm(projectNumber);
  const from = startOf(filter?.from);
  const to = endOf(filter?.to);

  const productById = new Map(products.map((p) => [String(p.id), p]));
  const productByRef = new Map(products.map((p) => [norm(p.reference), p]));
  const catById = new Map(subCategories.map((c) => [c.id, c.name]));

  const art = new Map<string, CostLine>();
  const cat = new Map<string, CostLine>();
  const month = new Map<string, CostLine>();
  const usr = new Map<string, CostLine>();
  const dep = new Map<string, CostLine>();
  const missing = new Set<string>();
  const items = new Set<string>();
  const rows: CostRow[] = [];
  let spent = 0;
  let returned = 0;
  let count = 0;

  for (const m of movements) {
    if (!target || norm(m.site_number) !== target || target === 'catalogue') continue;
    const kind = movementKind(m);
    if (!kind) continue;
    const ts = Date.parse(String(m.created_at || ''));
    if (from !== null && Number.isFinite(ts) && ts < from) continue;
    if (to !== null && Number.isFinite(ts) && ts > to) continue;

    const qty = Math.abs(Number(m.quantity_changed ?? m.quantity ?? 0)) || 0;
    const prod = productById.get(String(m.product_id)) || productByRef.get(norm(m.product_ref));
    const ref = String(m.product_ref || prod?.reference || m.product_id || '?');
    let amount = Number(m.total_cost);
    if (!Number.isFinite(amount) || amount <= 0) {
      const unit = Number(prod?.unit_price) || 0;
      amount = unit > 0 ? qty * unit : 0;
      if (amount === 0 && kind === 'OUT') missing.add(ref);
    }
    amount = round2(Math.abs(amount));
    const signed = kind === 'OUT' ? amount : -amount;
    if (kind === 'OUT') spent += amount;
    else returned += amount;
    count += 1;
    items.add(ref);

    const label = prod ? `${prod.brand || ''} ${prod.model || ''}`.trim() || ref : ref;
    const catName = (prod?.sub_category_id != null ? catById.get(prod.sub_category_id) : undefined) || prod?.tags || '—';
    const when = Number.isFinite(ts) ? new Date(ts) : null;
    const monthKey = when ? `${when.getFullYear()}-${String(when.getMonth() + 1).padStart(2, '0')}` : '—';
    const user = String(m.user_name || '—');
    const depot = String(m.depot_name || '—');
    const q = kind === 'OUT' ? qty : -qty;

    addTo(art, ref, label, signed, q);
    addTo(cat, catName, catName, signed, q);
    addTo(month, monthKey, monthKey, signed, q);
    addTo(usr, user, user, signed, q);
    addTo(dep, depot, depot, signed, q);
    rows.push({
      date: when ? when.toISOString() : '',
      type: kind,
      reference: ref,
      label,
      category: catName,
      depot,
      user,
      quantity: qty,
      signedAmount: signed,
    });
  }

  rows.sort((a, b) => b.date.localeCompare(a.date));
  return {
    projectNumber,
    total: round2(spent - returned),
    spent: round2(spent),
    returned: round2(returned),
    movementCount: count,
    distinctItems: items.size,
    byArticle: finish(art),
    byCategory: finish(cat),
    byMonth: finish(month, false),
    byUser: finish(usr),
    byDepot: finish(dep),
    missingPrice: Array.from(missing).sort(),
    rows,
  };
}

function csvCell(v: unknown): string {
  let s = String(v ?? '');
  // neutralise l'injection de formules (=, +, -, @) sauf nombres
  if (/^[=+\-@]/.test(s) && !/^-?\d+([.,]\d+)?$/.test(s)) s = `'${s}`;
  return /[";\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV détaillé (séparateur « ; », UTF-8 avec BOM) : une ligne par mouvement. */
export function buildProjectCostCsv(result: ProjectCostResult): string {
  const header = ['Date', 'Type', 'Référence', 'Désignation', 'Catégorie', 'Dépôt', 'Utilisateur', 'Quantité', 'Montant (€)'];
  const lines = result.rows.map((r) =>
    [
      r.date.slice(0, 10),
      r.type === 'OUT' ? 'Sortie' : 'Retour',
      r.reference,
      r.label,
      r.category,
      r.depot,
      r.user,
      r.quantity,
      r.signedAmount.toFixed(2).replace('.', ','),
    ]
      .map(csvCell)
      .join(';')
  );
  const footer = [
    '',
    '',
    '',
    '',
    '',
    '',
    `Total chantier ${result.projectNumber}`,
    '',
    result.total.toFixed(2).replace('.', ','),
  ]
    .map(csvCell)
    .join(';');
  return '﻿' + [header.join(';'), ...lines, footer].join('\r\n');
}
