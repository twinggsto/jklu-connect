/**
 * Utility for resolving canonical auth redirect URLs across environments.
 * 
 * - In the browser: uses window.location.origin to support local development ports
 *   (e.g., http://localhost:5173, http://localhost:4173) and production (https://jklu-connect.pages.dev)
 *   or custom domains dynamically.
 * - In SSR/Node/test contexts: falls back to VITE_SITE_URL or the production Cloudflare Pages URL.
 */
export function getAuthRedirectUrl(path: string = '/login'): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;

  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}${normalizedPath}`;
  }

  const envSiteUrl = import.meta.env.VITE_SITE_URL || 'https://jklu-connect.pages.dev';
  return `${envSiteUrl.replace(/\/+$/, '')}${normalizedPath}`;
}
