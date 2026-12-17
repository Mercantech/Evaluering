/** Public student links only. Teacher login and API requests stay on Evaluering. */
export function evaluationShareUrl(code?: string): string {
  if (!code || typeof window === 'undefined') return '';

  const base =
    process.env.NEXT_PUBLIC_EVAL_SHARE_BASE_URL?.trim() ||
    (process.env.NODE_ENV === 'production' ? 'https://lup.dk/eval' : '/s');
  const url = new URL(base, window.location.origin);
  url.pathname = `${url.pathname.replace(/\/+$/, '')}/${encodeURIComponent(code)}`;
  return url.href;
}
