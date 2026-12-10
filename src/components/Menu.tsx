import { type KeyboardEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { cx } from './cx'
import { Chevron } from './icons'
import { useDismiss } from './popover'

export type MenuAction = {
  label: string
  onSelect: () => void
}

/**
 * A button that opens a short list of actions, such as the account menu.
 * Follows the WAI-ARIA menu button: arrows and Home/End move between items,
 * Escape closes and returns focus to the button, Tab closes and moves on.
 * `heading` is a line of context above the items, e.g. who is signed in.
 */
export function Menu({
  label,
  heading,
  items,
  className,
  'aria-label': ariaLabel,
}: {
  label: ReactNode
  heading?: string
  items: MenuAction[]
  className?: string
  /** Name for the button when `label` alone is unclear. */
  'aria-label'?: string
}) {
  const menuId = useId()
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  // Which item takes focus; null while closed.
  const [focus, setFocus] = useState<number | null>(null)
  const open = focus !== null

  useDismiss(open, () => setFocus(null), root)
  useEffect(() => {
    if (focus !== null) refs.current[focus]?.focus()
  }, [focus])

  const close = (refocus: boolean) => {
    setFocus(null)
    if (refocus) trigger.current?.focus()
  }

  function onTriggerKey(e: KeyboardEvent) {
    if (e.key === 'ArrowDown') setFocus(0)
    else if (e.key === 'ArrowUp') setFocus(items.length - 1)
    else return
    e.preventDefault()
  }

  function onMenuKey(e: KeyboardEvent) {
    const n = items.length
    const at = refs.current.findIndex((el) => el === document.activeElement)
    if (e.key === 'ArrowDown') setFocus((at + 1) % n)
    else if (e.key === 'ArrowUp') setFocus((at - 1 + n) % n)
    else if (e.key === 'Home') setFocus(0)
    else if (e.key === 'End') setFocus(n - 1)
    else if (e.key === 'Escape') {
      e.stopPropagation()
      close(true)
    } else if (e.key === 'Tab') return close(false)
    else return
    e.preventDefault()
  }

  return (
    <div ref={root} className={cx('ui-menu', className)}>
      <button
        ref={trigger}
        type="button"
        className="ui-menu__trigger btn-compact"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={ariaLabel}
        onClick={() => (open ? close(false) : setFocus(0))}
        onKeyDown={onTriggerKey}
      >
        {label}
        <Chevron className="ui-menu__chevron" />
      </button>
      <div
        id={menuId}
        role="menu"
        aria-label={heading ?? ariaLabel}
        hidden={!open}
        className="ui-popover ui-popover--end ui-menu__list"
        onKeyDown={onMenuKey}
      >
        {heading && (
          // Read out as the menu's name, so hidden here to avoid saying it twice.
          <div className="ui-menu__heading" aria-hidden="true" onMouseDown={(e) => e.preventDefault()}>
            {heading}
          </div>
        )}
        {items.map((item, i) => (
          <button
            key={item.label}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="menuitem"
            tabIndex={-1}
            className="ui-menu__item"
            onClick={() => {
              close(true)
              item.onSelect()
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  )
}
