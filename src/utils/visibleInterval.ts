/**
 * Comme setInterval, mais ne s'exécute que lorsque la page est visible, et rattrape immédiatement
 * au retour au premier plan si au moins `ms` se sont écoulés. Économise données et batterie en arrière-plan.
 * Retourne une fonction d'arrêt.
 */
export function visibleInterval(fn: () => void, ms: number): () => void {
  let last = Date.now();
  const isVisible = () => typeof document === 'undefined' || document.visibilityState === 'visible';
  const run = () => {
    last = Date.now();
    fn();
  };
  const id = setInterval(() => {
    if (isVisible()) run();
  }, ms);
  const onVisible = () => {
    if (isVisible() && Date.now() - last >= ms) run();
  };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisible);
  return () => {
    clearInterval(id);
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisible);
  };
}
