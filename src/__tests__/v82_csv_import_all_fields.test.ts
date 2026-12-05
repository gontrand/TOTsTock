import { describe, it, expect } from 'vitest';
import {
  buildCsvImportTemplateContent,
  guessCsvColumnMapping,
  parseCsvText,
  validateCsvProductImport,
} from '../services/csvProductImport';
import type { Product } from '../types';

describe('v5.28.9 — import CSV : tous les champs de la fiche article', () => {
  it('reconnaît les en-têtes FR/EN de tags, fournisseur 2, pièce, étagère et QR Code', () => {
    const m = guessCsvColumnMapping([
      'Référence', 'Tags', 'Fournisseur', 'Réf fournisseur', 'Fournisseur 2', 'Réf fournisseur 2',
      'Pièce', 'Étagère', 'QR Code', 'Description',
    ]);
    expect(m.reference).toBe('Référence');
    expect(m.tags).toBe('Tags');
    expect(m.supplier_1_name).toBe('Fournisseur');
    expect(m.ref_supplier_1).toBe('Réf fournisseur');
    expect(m.supplier_2_name).toBe('Fournisseur 2');
    expect(m.ref_supplier_2).toBe('Réf fournisseur 2');
    expect(m.room_name).toBe('Pièce');
    expect(m.shelf_name).toBe('Étagère');
    expect(m.qr_code).toBe('QR Code');
    expect(m.description).toBe('Description');
    const en = guessCsvColumnMapping(['sku', 'tag', 'supplier_2', 'supplier_ref_2', 'room', 'shelf', 'qr_code']);
    expect(en.tags).toBe('tag');
    expect(en.supplier_2_name).toBe('supplier_2');
    expect(en.ref_supplier_2).toBe('supplier_ref_2');
    expect(en.room_name).toBe('room');
    expect(en.shelf_name).toBe('shelf');
    expect(en.qr_code).toBe('qr_code');
  });

  it('importe tous les champs, avec neutralisation des formules et conservation si cellule vide', () => {
    const rows = [
      {
        ref: 'R-1', model: 'Vis', tags: 'visserie, inox', f2: 'Rexel', rf2: 'RX-1', room: 'Salle A', shelf: 'Étagère 2',
        qr: 'QR_R-1', desc: '=HYPERLINK("x")', bc: 'AB_12-x',
      },
      { ref: 'R-2', model: 'Écrou', tags: '', f2: '', rf2: '', room: '', shelf: '', qr: '', desc: '', bc: '' },
    ];
    const existing = [
      { id: 'p2', reference: 'R-2', brand: 'X', model: 'Écrou', tags: 'ancien', supplier_2_name: 'Old', ref_supplier_2: 'O-2',
        room_name: 'Salle Z', shelf_name: 'E9', qr_code: 'QR-OLD', unit_price: 1, quantity: 0, min_stock_alert: 0 } as unknown as Product,
    ];
    const mapping = {
      reference: 'ref', model: 'model', tags: 'tags', supplier_2_name: 'f2', ref_supplier_2: 'rf2',
      room_name: 'room', shelf_name: 'shelf', qr_code: 'qr', description: 'desc', barcode: 'bc',
    };
    const out = validateCsvProductImport({ rows, mapping, existingProducts: existing, duplicateStrategy: 'update' });
    const d1 = out.rows[0].productDraft;
    expect(d1.tags).toBe('visserie, inox');
    expect(d1.supplier_2_name).toBe('Rexel');
    expect(d1.ref_supplier_2).toBe('RX-1');
    expect(d1.room_name).toBe('Salle A');
    expect(d1.shelf_name).toBe('Étagère 2');
    expect(d1.qr_code).toBe('QR_R-1');
    expect(d1.barcode).toBe('AB_12-x');
    expect(d1.description.startsWith('=')).toBe(false);
    const d2 = out.rows[1].productDraft;
    expect(d2.tags).toBe('ancien');
    expect(d2.supplier_2_name).toBe('Old');
    expect(d2.ref_supplier_2).toBe('O-2');
    expect(d2.room_name).toBe('Salle Z');
    expect(d2.shelf_name).toBe('E9');
    expect(d2.qr_code).toBe('QR-OLD');
  });

  it('le fichier modèle contient les nouvelles colonnes et se ré-importe sans erreur', () => {
    const csv = buildCsvImportTemplateContent();
    const sheet = parseCsvText(csv);
    expect(sheet.error).toBeUndefined();
    for (const h of ['description', 'tags', 'supplier_2_name', 'ref_supplier_2', 'room_name', 'shelf_name', 'qr_code']) {
      expect(sheet.headers).toContain(h);
    }
    const mapping = guessCsvColumnMapping(sheet.headers);
    expect(mapping.tags).toBe('tags');
    expect(mapping.supplier_1_name).toBe('supplier_1_name');
    expect(mapping.ref_supplier_1).toBe('ref_supplier_1');
    const out = validateCsvProductImport({ rows: sheet.rows, mapping, existingProducts: [] });
    expect(out.errorCount).toBe(0);
    expect(out.rows[0].productDraft.tags).toBe('visserie, inox');
    expect(out.rows[0].productDraft.supplier_2_name).toBe('Distrimo');
  });
});
