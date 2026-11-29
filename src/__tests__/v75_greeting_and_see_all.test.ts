import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { firstNameOf } from '../components/GreetingBanner';

const read = (p: string) => fs.readFileSync(path.resolve(__dirname, '../../', p), 'utf8');

describe('v5.27.3 — message d’accueil et « Voir tout le journal » sur PC', () => {
  it('extrait le prénom', () => {
    expect(firstNameOf('Jean Martin')).toBe('Jean');
    expect(firstNameOf('  Administrateur Principal ')).toBe('Administrateur');
    expect(firstNameOf(undefined)).toBe('');
  });
  it('le bandeau distingue première connexion, bonjour et bonsoir, une fois par session', () => {
    const src = read('src/components/GreetingBanner.tsx');
    expect(src).toContain('tot.welcomed.v1.');
    expect(src).toContain('tot.greeted.v1.');
    expect(src).toContain('Bienvenue ${name} sur TOT Stock');
    expect(src).toContain('Bonjour ${name}');
    expect(src).toContain('Bonsoir ${name}');
    expect(src).toContain('getHours() >= 18');
    expect(src).toContain('SHOW_MS = 60000');
  });
  it('le bandeau est monté sur mobile et sur bureau connectés', () => {
    const app = read('src/App.tsx');
    expect((app.match(/<GreetingBanner \/>/g) || []).length).toBe(2);
  });
  it('« Voir tout le journal » ouvre le journal d’audit (ou Mouvements) sur bureau', () => {
    const feed = read('src/components/RecentActivityFeed.tsx');
    expect(feed).toContain('onSeeAll ? onSeeAll() : setActiveTab(\'movements\')');
    const page = read('src/desktop/pages/DesktopDashboardPage.tsx');
    expect(page).toMatch(/perm_audit_view'\) \? 'audit_log' : 'movements'/);
  });
});
