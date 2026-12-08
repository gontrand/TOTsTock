import { describe, it, expect } from 'vitest';
import { getInitialInsertStatus, planOrderResume, replayOrderTransitions } from '../services/orderReplay';

function fakeClient(log: any[], failAt?: string) {
  return {
    from: () => ({
      update: (p: any) => ({
        eq: async () => {
          log.push(p.status);
          return { error: failAt === p.status ? { code: '42501', message: 'x' } : null };
        },
      }),
    }),
  } as any;
}

describe('commande hors-ligne : rejeu des transitions', () => {
  it('statut initial accepté par la RLS', () => {
    expect(getInitialInsertStatus('READY')).toBe('PENDING');
    expect(getInitialInsertStatus('COLLECTED')).toBe('PENDING');
    expect(getInitialInsertStatus('PENDING')).toBe('PENDING');
    expect(getInitialInsertStatus('WAITING_APPROVAL')).toBe('WAITING_APPROVAL');
    expect(getInitialInsertStatus('REJECTED')).toBe('WAITING_APPROVAL');
  });
  it('rejoue PREPARING -> READY -> COLLECTED', async () => {
    const log: any[] = [];
    const r = await replayOrderTransitions(fakeClient(log), 't', 'id', 'PENDING', 'COLLECTED', { signature_data: 's' }, {});
    expect(r.error).toBe(undefined);
    expect(log).toEqual(['PREPARING', 'READY', 'COLLECTED']);
  });
  it('s arrête à READY', async () => {
    const log: any[] = [];
    await replayOrderTransitions(fakeClient(log), 't', 'id', 'PENDING', 'READY', {}, {});
    expect(log).toEqual(['PREPARING', 'READY']);
  });
  it('remonte l erreur', async () => {
    const log: any[] = [];
    const r = await replayOrderTransitions(fakeClient(log, 'READY'), 't', 'id', 'PENDING', 'COLLECTED', {}, {});
    expect(r.error.code).toBe('42501');
    expect(log).toEqual(['PREPARING', 'READY']);
  });

  it('reprise après coupure : repart du statut serveur, sans régression', async () => {
    expect(planOrderResume('PREPARING', 'COLLECTED')).toBe('replay');
    expect(planOrderResume('COLLECTED', 'READY')).toBe('already_done');
    expect(planOrderResume('COLLECTED', 'COLLECTED')).toBe('already_done');
    expect(planOrderResume('READY', 'PREPARING')).toBe('already_done');
    const log: any[] = [];
    await replayOrderTransitions(fakeClient(log), 't', 'id', 'PREPARING', 'COLLECTED', { signature_data: 's' }, {});
    expect(log).toEqual(['READY', 'COLLECTED']);
  });
});
