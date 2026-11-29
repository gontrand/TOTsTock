import { useSyncExternalStore } from 'react';

// Compte à rebours d'inactivité hors état React global : la valeur change chaque seconde, mais seuls les écrans
// qui l'affichent (Profil, Paramètres) s'y abonnent. Évite de re-rendre toute l'application 60 fois par minute.
let current: number | null = null;
const listeners = new Set<() => void>();

export function setInactivityRemaining(seconds: number): void {
  if (seconds === current) return;
  current = seconds;
  listeners.forEach((l) => l());
}

export function getInactivityRemaining(): number | null {
  return current;
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};

export function useInactivityRemaining(): number | null {
  return useSyncExternalStore(subscribe, getInactivityRemaining, getInactivityRemaining);
}
