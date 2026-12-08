import type { SupabaseClient } from '@supabase/supabase-js';

/** Statut accepté par la politique RLS d'insertion pour une commande dont le statut final est `target`. */
export function getInitialInsertStatus(target: string | undefined | null): string {
  const t = String(target || '');
  if (t === 'WAITING_APPROVAL' || t === 'PENDING') return t;
  if (t === 'REJECTED') return 'WAITING_APPROVAL';
  return 'PENDING';
}

const ORDER_REPLAY_CHAIN = ['PENDING', 'PREPARING', 'READY', 'COLLECTED'];

/** Rejoue les transitions de statut d'une commande insérée à l'état initial jusqu'au statut final. */
export async function replayOrderTransitions(
  client: SupabaseClient,
  table: string,
  orderId: string,
  from: string,
  target: string,
  fields: Record<string, any>,
  legacyFields: Record<string, any>
): Promise<{ error?: any }> {
  let steps: string[];
  if (target === 'REJECTED' || target === 'CANCELLED') {
    steps = [target];
  } else {
    const i = ORDER_REPLAY_CHAIN.indexOf(from);
    const j = ORDER_REPLAY_CHAIN.indexOf(target);
    steps = i >= 0 && j > i ? ORDER_REPLAY_CHAIN.slice(i + 1, j + 1) : [target];
  }
  for (const st of steps) {
    const isLast = st === steps[steps.length - 1];
    // Étapes intermédiaires : statut seul (+ préparateur) ; dernière étape : tous les champs (signature incluse)
    const payload = isLast
      ? { ...fields, status: st }
      : {
          status: st,
          preparer_id: fields.preparer_id ?? null,
          preparer_name: fields.preparer_name ?? null,
          assigned_at: fields.assigned_at ?? null,
        };
    let { error } = await client.from(table).update(payload).eq('id', orderId);
    if (error && isLast && !['42501', '23514', '22023', 'P0001'].includes(String(error.code || ''))) {
      const r = await client.from(table).update({ ...legacyFields, status: st }).eq('id', orderId);
      error = r.error;
    }
    if (error) return { error };
  }
  return {};
}


/**
 * Décide comment reprendre la synchro d'une commande déjà présente sur le serveur :
 * - 'already_done' : le serveur est au même statut ou plus avancé (aucune régression, aucun doublon) ;
 * - 'replay' : rejouer les étapes manquantes depuis le statut serveur ;
 * - 'none' : cas non géré (statut inconnu ou terminal divergent).
 */
export function planOrderResume(
  serverStatus: string | null | undefined,
  target: string | null | undefined
): 'already_done' | 'replay' | 'none' {
  const sv = String(serverStatus || '');
  const tg = String(target || '');
  const i = ORDER_REPLAY_CHAIN.indexOf(sv);
  const j = ORDER_REPLAY_CHAIN.indexOf(tg);
  if (sv === tg) return 'already_done';
  if (i >= 0 && j >= 0) return j > i ? 'replay' : 'already_done';
  if (sv === 'WAITING_APPROVAL' && j >= 0) return 'none';
  return 'none';
}
