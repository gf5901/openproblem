import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { cx } from './cx'
import { ToastContext, type ToastInput } from './toast-context'

type Item = ToastInput & { id: number }
const TIMEOUT_MS = { success: 4000, info: 5000, error: 8000 }
const MAX_SHOWN = 3

/**
 * Short confirmations after an action ("Pledge recorded"). Errors the person
 * must fix stay inline next to the form; toasts report outcomes. A toast
 * pauses while hovered or focused, so it can be read.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Item[]>([])
  const nextId = useRef(1)
  const dismiss = useCallback((id: number) => setItems((xs) => xs.filter((x) => x.id !== id)), [])
  const toast = useCallback((t: ToastInput) => {
    const id = nextId.current++
    setItems((xs) => [...xs, { ...t, id }].slice(-MAX_SHOWN))
  }, [])

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <section className="ui-toasts" aria-label="Notifications">
        {items.map((t) => (
          <Toast key={t.id} item={t} onDismiss={dismiss} />
        ))}
      </section>
    </ToastContext.Provider>
  )
}

function Toast({ item, onDismiss }: { item: Item; onDismiss: (id: number) => void }) {
  const tone = item.tone ?? 'success'
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    if (paused) return
    const t = setTimeout(() => onDismiss(item.id), TIMEOUT_MS[tone])
    return () => clearTimeout(t)
  }, [paused, tone, item.id, onDismiss])

  return (
    <div
      className={cx('ui-toast', `ui-toast--${tone}`)}
      role={tone === 'error' ? 'alert' : 'status'}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span className="ui-toast__mark" aria-hidden="true" />
      <div className="ui-toast__text">
        <p className="ui-toast__title">{item.title}</p>
        {item.description && <p className="ui-toast__description">{item.description}</p>}
      </div>
      <button type="button" className="ui-toast__close" aria-label="Dismiss" onClick={() => onDismiss(item.id)}>
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      </button>
    </div>
  )
}
