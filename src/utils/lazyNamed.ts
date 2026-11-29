import React from 'react';

// Un fichier découpé peut échouer à charger (réseau coupé au mauvais moment, ancienne version en cache) :
// une seconde tentative règle la plupart des cas avant de remonter l'erreur.
async function loadWithRetry<T>(loader: () => Promise<T>): Promise<T> {
  try {
    return await loader();
  } catch {
    await new Promise((r) => setTimeout(r, 400));
    return loader();
  }
}

/** React.lazy pour un export nommé : lazyNamed(() => import('./Page'), 'Page'). */
export function lazyNamed<M extends Record<string, unknown>, K extends keyof M>(
  loader: () => Promise<M>,
  name: K
): React.LazyExoticComponent<M[K] extends React.ComponentType<any> ? M[K] : React.ComponentType<any>> {
  return React.lazy(() =>
    loadWithRetry(loader).then((m) => ({ default: m[name] as unknown as React.ComponentType<any> }))
  ) as any;
}

/**
 * Fenêtre chargée à la demande, avec sa propre limite Suspense (sans repli visible) : le reste de
 * l'écran reste affiché pendant le chargement. À utiliser comme un composant normal.
 */
export function lazyModal<M extends Record<string, unknown>, K extends keyof M>(
  loader: () => Promise<M>,
  name: K
): React.ComponentType<any> {
  const Lazy = lazyNamed(loader, name) as React.ComponentType<any>;
  const Wrapped: React.FC<any> = (props) =>
    React.createElement(React.Suspense, { fallback: null }, React.createElement(Lazy, props));
  return Wrapped;
}
