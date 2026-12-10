import { useEffect, useSyncExternalStore } from 'react'

// Hash routes (GitHub Pages has no server rewrites): #/  #/new  #/p/<id>
// The index keeps its filters after a "?": #/?topic=math&sort=funded
function parse() {
  const raw = location.hash.slice(1) || '/'
  const at = raw.indexOf('?')
  return at < 0 ? { path: raw, query: '' } : { path: raw.slice(0, at) || '/', query: raw.slice(at + 1) }
}

// The filters last used on the index, so "back to the index" returns to the same list.
let indexQuery = ''
const listeners = new Set<() => void>()
function changed() {
  const { path, query } = parse()
  if (path === '/') indexQuery = query
  listeners.forEach((notify) => notify())
}
changed()
addEventListener('hashchange', changed)

function subscribe(notify: () => void) {
  listeners.add(notify)
  return () => {
    listeners.delete(notify)
  }
}

/** The page: "/", "/new", "/p/<id>". Filters after "?" are not part of it. */
export function useRoute(): string {
  return useSyncExternalStore(subscribe, () => parse().path)
}

/** What follows "?" in the hash, for URLSearchParams. */
export function useQuery(): string {
  return useSyncExternalStore(subscribe, () => parse().query)
}

/**
 * Edit what follows "?" in place, so filters don't each add a step to the Back
 * button. `edit` gets the parameters as they are now, not as they were at render.
 */
export function replaceQuery(edit: (params: URLSearchParams) => void) {
  const { path, query } = parse()
  const params = new URLSearchParams(query)
  edit(params)
  const next = params.toString()
  history.replaceState(history.state, '', `#${path}${next && `?${next}`}`)
  changed()
}

/** Link to the index, with the filters the person last had there. */
export const indexHref = () => `#/${indexQuery && `?${indexQuery}`}`

const SITE_TITLE = document.title

/** Name the browser tab after the page; the site's own title returns when the page is left. */
export function usePageTitle(title: string | undefined) {
  useEffect(() => {
    if (!title) return
    document.title = `${title} · OpenProblem`
    return () => {
      document.title = SITE_TITLE
    }
  }, [title])
}
