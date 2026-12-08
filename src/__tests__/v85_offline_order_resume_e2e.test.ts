import { describe, it, expect } from 'vitest';
import { upsertOrderToSupabase } from '../services/clientSupabase';

/**
 * Faux serveur Supabase en mémoire qui reproduit :
 * - la politique RLS d'insertion (statuts WAITING_APPROVAL / PENDING uniquement) ;
 * - le trigger de transitions de stk_material_orders (saut interdit 22023, commande clôturée 22023,
 *   signature obligatoire pour COLLECTED) ;
 * - une coupure réseau injectable après N écritures réussies.
 */
const NEXT: Record<string, string[]> = {
  WAITING_APPROVAL: ['PENDING', 'REJECTED'],
  PENDING: ['PREPARING'],
  PREPARING: ['READY'],
  READY: ['COLLECTED'],
};
function makeServer(opts: { cutAfterWrites?: number } = {}) {
  const rows = new Map<string, any>();
  const log: string[] = [];
  let writes = 0;
  let cut = opts.cutAfterWrites ?? Infinity;
  const net = { error: { message: 'TypeError: Failed to fetch' } };
  const chain: any = new Proxy(function () {}, {
    get: (_t, k) => (k === 'then' ? (r: any) => r({ data: null, error: null }) : chain),
    apply: () => chain,
  });
  const orderBuilder = {
    update(payload: any) {
      return {
        eq(_c: string, id: string) {
          let memo: Promise<any> | null = null;
          const exec = () => {
            if (!memo) {
              memo = (async () => {
                if (writes >= cut) return { data: null, ...net };
                const old = rows.get(id);
                if (!old) return { data: [], error: null };
                if (['COLLECTED', 'CANCELLED', 'REJECTED'].includes(old.status)) {
                  return { data: null, error: { code: '22023', message: `Commande ${old.order_number} déjà clôturée (${old.status}): aucune modification autorisée.` } };
                }
                if (payload.status && payload.status !== old.status) {
                  const ok = (NEXT[old.status] || []).includes(payload.status) || payload.status === 'CANCELLED';
                  if (!ok) return { data: null, error: { code: '22023', message: `Transition de statut non autorisée de ${old.status} vers ${payload.status}.` } };
                  if (payload.status === 'COLLECTED' && !payload.signature_data) {
                    return { data: null, error: { code: '23514', message: 'Signature obligatoire' } };
                  }
                }
                writes++;
                log.push(`UPDATE ${old.status}->${payload.status ?? old.status}`);
                rows.set(id, { ...old, ...payload });
                return { data: [{ id, order_number: old.order_number }], error: null };
              })();
            }
            return memo;
          };
          return { then: (r: any, j: any) => exec().then(r, j), select: () => exec() };
        },
      };
    },
    upsert(arr: any[]) {
      return (async () => {
        if (writes >= cut) return net;
        const m = arr[0];
        if (!rows.has(m.id) && !['WAITING_APPROVAL', 'PENDING'].includes(m.status)) {
          return { error: { code: '42501', message: 'new row violates row-level security policy for table "stk_material_orders"' } };
        }
        writes++;
        log.push(`INSERT ${m.status}`);
        rows.set(m.id, { ...(rows.get(m.id) || {}), ...m });
        return { error: null };
      })();
    },
    select() {
      return {
        eq: (_c: string, id: string) => ({
          maybeSingle: async () => ({ data: rows.has(id) ? { status: rows.get(id).status } : null, error: null }),
        }),
        ilike: async () => ({ data: [], error: null }),
      };
    },
  };
  const client: any = {
    from: (t: string) => (t === 'stk_material_orders' ? orderBuilder : chain),
    rpc: async () => ({ data: null, error: { message: 'rpc indisponible' } }),
  };
  return { client, rows, log, reconnect: () => { cut = Infinity; } };
}

const baseOrder: any = {
  id: '11111111-1111-1111-1111-111111111111',
  order_number: '04000502-CMD-261207-01_OFF',
  site_number: '04000502',
  requester_id: 'u1',
  requester_name: 'Esaïe',
  created_at: '2026-12-07T10:00:00.000Z',
  items: [],
  total_cost: 0,
};
const sig = 'data:image/png;base64,AAAAAAAAAAAAAAAAAAAA';

describe('commande hors-ligne : synchronisation de bout en bout (faux serveur)', () => {
  it('commande jamais envoyée, retirée en local : insertion initiale puis rejeu complet', async () => {
    const s = makeServer();
    const r = await upsertOrderToSupabase(s.client, { ...baseOrder, status: 'COLLECTED', signature_data: sig, collected_by: 'Esaïe' });
    expect(r.success).toBe(true);
    expect(s.rows.get(baseOrder.id).status).toBe('COLLECTED');
    expect(s.rows.get(baseOrder.id).signature_data).toBe(sig);
    expect(s.log).toEqual(['INSERT PENDING', 'UPDATE PENDING->PREPARING', 'UPDATE PREPARING->READY', 'UPDATE READY->COLLECTED']);
  });

  it('coupure après PREPARING puis reconnexion : reprise sans régression ni doublon', async () => {
    const s = makeServer({ cutAfterWrites: 2 }); // INSERT + PREPARING passent, READY est coupé
    const order = { ...baseOrder, status: 'COLLECTED', signature_data: sig, collected_by: 'Esaïe' };
    const r1 = await upsertOrderToSupabase(s.client, order);
    expect(r1.success).toBe(false);
    expect(r1.isNetworkError).toBe(true);
    expect(s.rows.get(baseOrder.id).status).toBe('PREPARING');
    s.reconnect();
    const r2 = await upsertOrderToSupabase(s.client, order);
    expect(r2.success).toBe(true);
    expect(s.rows.get(baseOrder.id).status).toBe('COLLECTED');
    expect(s.log).toEqual(['INSERT PENDING', 'UPDATE PENDING->PREPARING', 'UPDATE PREPARING->READY', 'UPDATE READY->COLLECTED']);
  });

  it('commande déjà retirée sur le serveur : nouvelle synchro sans erreur ni modification', async () => {
    const s = makeServer();
    const order = { ...baseOrder, status: 'COLLECTED', signature_data: sig, collected_by: 'Esaïe' };
    await upsertOrderToSupabase(s.client, order);
    const before = s.log.length;
    const r = await upsertOrderToSupabase(s.client, order);
    expect(r.success).toBe(true);
    expect(s.log.length).toBe(before);
  });

  it('copie locale en retard (READY) alors que le serveur est déjà COLLECTED : aucune régression', async () => {
    const s = makeServer();
    await upsertOrderToSupabase(s.client, { ...baseOrder, status: 'COLLECTED', signature_data: sig, collected_by: 'Esaïe' });
    const r = await upsertOrderToSupabase(s.client, { ...baseOrder, status: 'READY' });
    expect(r.success).toBe(true);
    expect(s.rows.get(baseOrder.id).status).toBe('COLLECTED');
  });

  it('serveur annulé alors que le local est retiré : erreur claire, rien n\'est modifié', async () => {
    const s = makeServer();
    await upsertOrderToSupabase(s.client, { ...baseOrder, status: 'PENDING' });
    s.rows.set(baseOrder.id, { ...s.rows.get(baseOrder.id), status: 'CANCELLED' });
    const r = await upsertOrderToSupabase(s.client, { ...baseOrder, status: 'COLLECTED', signature_data: sig });
    expect(r.success).toBe(false);
    expect(r.isNetworkError).toBe(false);
    expect(s.rows.get(baseOrder.id).status).toBe('CANCELLED');
  });
});
