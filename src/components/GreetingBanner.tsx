import React, { useEffect, useState } from 'react';
import { Sparkles, Sun, Moon } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { tr } from '../i18n/dutchTranslator';

const SHOW_MS = 60000;

const safeGet = (s: Storage | undefined, k: string): string | null => {
  try {
    return s ? s.getItem(k) : null;
  } catch {
    return null;
  }
};
const safeSet = (s: Storage | undefined, k: string, v: string) => {
  try {
    s?.setItem(k, v);
  } catch {
    /* stockage indisponible : le message s'affichera simplement à nouveau */
  }
};

export const firstNameOf = (fullName: string | undefined): string => {
  const n = (fullName || '').trim();
  return n ? n.split(/\s+/)[0] : '';
};

/**
 * Bandeau discret affiché 1 minute après la connexion (un clic le ferme) :
 * « Bienvenue X sur TOT Stock » à la toute première connexion de l'utilisateur sur cet appareil,
 * « Bonjour X » (« Bonsoir X » après 18 h) ensuite. Une seule fois par session.
 */
export const GreetingBanner: React.FC = () => {
  const { currentUser, language } = useApp();
  const [message, setMessage] = useState<{ text: string; first: boolean; evening: boolean } | null>(null);
  const userId = currentUser ? String(currentUser.id) : '';
  const userName = currentUser?.name;

  useEffect(() => {
    if (!userId) {
      setMessage(null);
      return;
    }
    const local = typeof localStorage !== 'undefined' ? localStorage : undefined;
    const session = typeof sessionStorage !== 'undefined' ? sessionStorage : undefined;
    const greetedKey = `tot.greeted.v1.${userId}`;
    if (safeGet(session, greetedKey)) return;
    safeSet(session, greetedKey, '1');

    const welcomedKey = `tot.welcomed.v1.${userId}`;
    const first = !safeGet(local, welcomedKey);
    if (first) safeSet(local, welcomedKey, '1');

    const name = firstNameOf(userName) || tr(language, 'vous', 'you', 'u');
    const evening = new Date().getHours() >= 18;
    const text = first
      ? tr(language, `Bienvenue ${name} sur TOT Stock`, `Welcome ${name} to TOT Stock`, `Welkom ${name} bij TOT Stock`)
      : evening
        ? tr(language, `Bonsoir ${name}`, `Good evening ${name}`, `Goedenavond ${name}`)
        : tr(language, `Bonjour ${name}`, `Hello ${name}`, `Hallo ${name}`);
    setMessage({ text, first, evening });
    const timer = setTimeout(() => setMessage(null), SHOW_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  if (!message) return null;
  const Icon = message.first ? Sparkles : message.evening ? Moon : Sun;
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="greeting-banner"
      onClick={() => setMessage(null)}
      title={tr(language, 'Cliquer pour fermer', 'Click to dismiss', 'Klik om te sluiten')}
      className="fixed top-3 left-1/2 -translate-x-1/2 z-[70] cursor-pointer max-w-[92vw]"
    >
      <div
        className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border text-sm font-semibold shadow-lg ${
          message.first
            ? 'bg-orange-100 text-orange-900 border-orange-300 dark:bg-orange-950 dark:text-orange-100 dark:border-orange-800'
            : 'bg-white text-slate-800 border-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700'
        }`}
      >
        <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span className="truncate">{message.text}</span>
      </div>
    </div>
  );
};
