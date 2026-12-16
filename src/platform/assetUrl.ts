/** Conserve le chemin de déploiement pour les ressources chargées par Phaser. */
export function assetUrl(path: string, base: string): string {
  if (!path || /[\\?#:]/u.test(path) || path.split('/').some((part) => part === '..' || part === '.')) {
    throw new Error('Le chemin de ressource doit être un chemin local sans traversée.');
  }

  return `${base.endsWith('/') ? base : `${base}/`}${path.replace(/^\/+/u, '')}`;
}
