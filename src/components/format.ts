/** "example.org/path" from a URL, so long links stay readable on phones. */
export function shortUrl(s: string) {
  try {
    const u = new URL(s)
    return u.hostname.replace(/^www\./, '') + (u.pathname === '/' ? '' : u.pathname)
  } catch {
    return s
  }
}
