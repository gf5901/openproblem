/** "example.org/path" from a URL, so long links stay readable on phones. */
export function shortUrl(s: string) {
  try {
    const u = new URL(s)
    return u.hostname.replace(/^www\./, '') + (u.pathname === '/' ? '' : u.pathname)
  } catch {
    return s
  }
}

const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto', style: 'short' })

/** "just now", "5 min. ago", "yesterday"; past a week, the date ("Dec 3"). */
export function relativeTime(date: Date, now: number) {
  const s = Math.round((date.getTime() - now) / 1000)
  const abs = Math.abs(s)
  if (abs < 45) return 'just now'
  if (abs < 3600) return rtf.format(Math.round(s / 60), 'minute')
  if (abs < 86400) return rtf.format(Math.round(s / 3600), 'hour')
  if (abs < 7 * 86400) return rtf.format(Math.round(s / 86400), 'day')
  const sameYear = date.getFullYear() === new Date(now).getFullYear()
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: sameYear ? undefined : 'numeric' })
}
