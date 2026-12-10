import { type RefObject, useEffect, useEffectEvent, useLayoutEffect, useState } from 'react'

/** Calls `onDismiss` when a pointer goes down outside `root` while `open`. */
export function useDismiss(open: boolean, onDismiss: () => void, root: RefObject<HTMLElement | null>) {
  const dismiss = useEffectEvent(onDismiss)
  useEffect(() => {
    if (!open) return
    const down = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) dismiss()
    }
    document.addEventListener('pointerdown', down)
    return () => document.removeEventListener('pointerdown', down)
  }, [open, root])
}

/**
 * Where a popup fits: below its anchor unless there is more room above, and
 * from the anchor's left edge unless that runs off the right of the window.
 * Measured before paint, so it never flickers into the wrong place.
 */
export function usePlacement(
  open: boolean,
  anchor: RefObject<HTMLElement | null>,
  popup: RefObject<HTMLElement | null>,
) {
  const [place, setPlace] = useState({ up: false, end: false })
  useLayoutEffect(() => {
    if (!open || !anchor.current || !popup.current) return
    const a = anchor.current.getBoundingClientRect()
    const p = popup.current.getBoundingClientRect()
    const below = window.innerHeight - a.bottom
    // Measuring the DOM before paint is what layout effects are for.
    // oxlint-disable-next-line react/set-state-in-effect
    setPlace({
      up: p.height + 8 > below && a.top > below,
      end: a.left + p.width + 8 > document.documentElement.clientWidth,
    })
  }, [open, anchor, popup])
  return place
}
