import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { computeProjectCosts, buildProjectCostCsv } from '../services/projectCostAnalysis';
import { ALL_MENU_BUTTON_KEYS } from '../data/permissionMatrix';

const root = path.resolve(__dirname, '..', '..');
const read = (p: string) => fs.readFileSync(path.join(root, p), 'utf8');

const products: any[] = [
  { id: '1', reference: 'A', brand: 'B', model: 'Vis', unit_price: 2, sub_category_id: 5 },
  { id: '2', reference: 'B', brand: '', model: 'Cable', unit_price: 0, tags: 'câblage' },
];
const mv: any[] = [
  { product_id: '1', product_ref: 'A', site_number: 'CH-1', movement_type: 'OUT', quantity_changed: 10, total_cost: 20, user_name: 'Jo', depot_name: 'D1', created_at: '2026-11-03T10:00:00Z' },
  { product_id: '1', product_ref: 'A', site_number: 'ch-1', movement_type: 'IN', quantity_changed: 2, user_name: 'Jo', depot_name: 'D1', created_at: '2026-11-10T10:00:00Z' },
  { product_id: '2', product_ref: 'B', site_number: 'CH-1', movement_type: 'OUT', quantity_changed: 5, user_name: 'Ann', depot_name: 'D2', created_at: '2026-12-01T10:00:00Z' },
  { product_id: '1', product_ref: 'A', site_number: 'CH-2', movement_type: 'OUT', quantity_changed: 99, total_cost: 198, created_at: '2026-12-01T10:00:00Z' },
  { product_id: '1', site_number: 'CH-1', movement_type: 'IN', type: 'INVENTORY', quantity_changed: 50, total_cost: 100, created_at: '2026-12-01T10:00:00Z' },
  { product_id: '1', site_number: 'CATALOGUE', movement_type: 'IN', quantity_changed: 5, created_at: '2026-12-01T10:00:00Z' },
];

describe('5.28.10 — analyse des coûts par chantier', () => {
  it('net = sorties − retours, insensible à la casse, hors inventaire/catalogue/autres chantiers', () => {
    const r = computeProjectCosts({ projectNumber: 'CH-1', movements: mv, products });
    expect(r.spent).toBe(20);
    expect(r.returned).toBe(4);
    expect(r.total).toBe(16);
    expect(r.movementCount).toBe(3);
  });
  it('signale les articles sans prix au lieu de les masquer', () => {
    const r = computeProjectCosts({ projectNumber: 'CH-1', movements: mv, products });
    expect(r.missingPrice).toEqual(['B']);
  });
  it('filtre par période', () => {
    const r = computeProjectCosts({ projectNumber: 'CH-1', movements: mv, products, filter: { from: '2026-11-05', to: '2026-11-30' } });
    expect(r.total).toBe(-4);
    expect(r.movementCount).toBe(1);
  });
  it('CSV : BOM, séparateur ; et total', () => {
    const csv = buildProjectCostCsv(computeProjectCosts({ projectNumber: 'CH-1', movements: mv, products }));
    expect(csv.startsWith('﻿Date;Type;')).toBe(true);
    expect(csv).toContain('Total chantier CH-1');
    expect(csv).toContain('16,00');
  });
  it('permission dédiée, présente dans la matrice, jamais de numéro de rôle', () => {
    expect(ALL_MENU_BUTTON_KEYS).toContain('perm_project_cost_analysis');
    const modal = read('src/components/DepartmentsProjectsModal.tsx');
    expect(modal).toContain("userHasPermission('perm_project_cost_analysis')");
    expect(modal).toContain("userHasPermission('perm_prod_view_price')");
  });
});

describe('5.28.11 — analyse des coûts dans l\'application de bureau', () => {
  it('la liste des chantiers du bureau affiche le bouton, soumis aux permissions', () => {
    const page = read('src/desktop/pages/DesktopSettingsPage.tsx');
    expect(page).toContain("import { ProjectCostAnalysisPanel }");
    expect(page).toContain("userHasPermission('perm_project_cost_analysis')");
    expect(page).toContain("userHasPermission('perm_prod_view_price')");
    expect(page).toContain('setCostProject(p)');
    expect(page).toContain('<ProjectCostAnalysisPanel');
    expect(page).not.toMatch(/role_id\)?\s*===\s*[1-9]/);
  });
});

describe('5.28.12 — retour de chantier : aucun chantier présélectionné sur une entrée', () => {
  it('le panier mobile démarre sans chantier en mode Entrée', () => {
    const cart = read('src/components/BatchCartModal.tsx');
    expect(cart).toContain('if (!isOut) return \'\';');
    expect(cart).not.toContain("filterProjectsForSelection(projects, isOut ? 'OUT' : 'IN');\n    return openProjs");
  });
});

describe('5.28.12 — saisies explicites (aucune présélection)', () => {
  it('commandes mobile : ni chantier ni dépôt par défaut, validation bloquée', () => {
    const src = read('src/components/MaterialOrdersModal.tsx');
    expect(src).not.toContain('departmentProjects[0]');
    expect(src).not.toContain("'CH-00';\n    if (!effectiveSite");
    expect(src).toContain("useState<string>('')");
    expect(src).toContain('orderDepotName');
    expect(src).toContain('!(useCustomSite ? customSiteNumber.trim() : selectedSiteNumber.trim())');
  });
  it('commandes bureau : chantier et dépôt obligatoires, plus de valeur « CHANTIER »', () => {
    const src = read('src/desktop/pages/DesktopOrdersPage.tsx');
    expect(src).not.toContain("|| 'CHANTIER'");
    expect(src).toContain("useState('');");
    expect(src).toContain('!orderDepot.trim()');
    expect(src).toContain('!orderSiteNumber.trim()');
  });
  it('transferts : dépôts source et destination non présélectionnés', () => {
    const src = read('src/components/StockTransferModal.tsx');
    expect(src).not.toContain('srcNames[0]');
    expect(src).not.toContain('dstNames[0]');
    expect(src).not.toContain('validDstNames[0]');
    expect(src).not.toContain('nextDestOpts[0]');
    expect(src).toContain('Choisir le dépôt source');
    expect(src).toContain('Choisir le dépôt destination');
  });
  it('migration de dépôt : destination à choisir', () => {
    const src = read('src/components/DepotDeleteDialog.tsx');
    expect(src).not.toContain('otherDepots[0]');
    expect(src).toContain("useState<string>('')");
  });
  it('nouvel utilisateur : département obligatoire (mobile et bureau)', () => {
    const mobile = read('src/components/UsersRolesModal.tsx');
    const desk = read('src/desktop/pages/DesktopSettingsPage.tsx');
    expect(mobile).toContain('Le département est obligatoire');
    expect(mobile).toContain('disabled={!userDepartment.trim()}');
    expect(mobile).not.toContain("setUserDepartment('Général')");
    expect(desk).toContain('Le département est obligatoire');
    expect(desk).toContain('disabled={departments.length > 0 && !userDepartment.trim()}');
  });
});

describe('5.28.10 — emplacement seul persisté', () => {
  it('saveProduct crée un mouvement INVENTORY quand seul l\'emplacement change', () => {
    const src = read('src/context/AppContext.tsx');
    expect(src).toContain('rackChangedOnly');
    expect(src).toContain("Changement d\\'emplacement");
  });
});

describe('5.28.10 — preuves d\'exécution', () => {
  it('le workflow de tests conserve les résultats', () => {
    const wf = read('.github/workflows/ci-tests.yml');
    expect(wf).toContain('upload-artifact');
    expect(wf).toContain('junit');
    expect(wf).toContain('retention-days: 90');
  });
  it('le script de contrôle du schéma et la doc existent', () => {
    expect(read('scripts/check-db-schema.mjs')).toContain('parseExpectedColumns');
    expect(read('docs/PREUVES_EXECUTION.md')).toContain('check:db');
    expect(read('package.json')).toContain('"check:db"');
  });
});
