/** The shop's own address, without a trailing slash. Browsers send origins in the same form. */
export function getSiteUrl() {
  return (process.env.CLIENT_URL?.trim() || 'http://localhost:5173').replace(/\/+$/, '');
}
