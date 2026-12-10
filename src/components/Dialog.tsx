import { type ReactNode, useEffect, useId, useRef } from 'react'
import { Button } from './Button'
import { cx } from './cx'

export type DialogProps = {
  open: boolean
  /** Called on Escape, the close button, or a click on the backdrop. */
  onClose: () => void
  title: ReactNode
  description?: ReactNode
  /** Buttons along the bottom, primary action last. */
  footer?: ReactNode
  size?: 'sm' | 'md'
  children?: ReactNode
}

/**
 * Modal dialog on the native <dialog> element, so the browser handles the
 * focus trap, Escape, the top layer and the inert background. Adds: focus
 * returns to whatever opened it, a backdrop click closes, page scroll locks.
 * Children mount only while open, so forms inside start fresh each time.
 * Put `data-autofocus` on the element that should take focus on open.
 */
export function Dialog({ open, onClose, title, description, footer, size = 'sm', children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  const titleId = useId()
  const descId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      opener.current = document.activeElement as HTMLElement | null
      dialog.showModal()
      // Native focus would land on the close button; prefer the marked field.
      dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    } else if (!open && dialog.open) {
      dialog.close()
      opener.current?.focus()
      opener.current = null
    }
  }, [open])

  return (
    <dialog
      ref={ref}
      className={cx('ui-dialog', `ui-dialog--${size}`)}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onCancel={(e) => {
        // Escape: let React state drive closing, so `open` and the DOM agree.
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      {open && (
        <div className="ui-dialog__panel">
          <div className="ui-dialog__head">
            <h2 id={titleId} className="ui-dialog__title">
              {title}
            </h2>
            <button type="button" className="ui-dialog__close" aria-label="Close" onClick={onClose}>
              <svg
                width="16"
                height="16"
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
          {description && (
            <p id={descId} className="ui-dialog__description">
              {description}
            </p>
          )}
          {children && <div className="ui-dialog__body">{children}</div>}
          {footer && <div className="ui-dialog__footer">{footer}</div>}
        </div>
      )}
    </dialog>
  )
}

/**
 * "Are you sure?" for actions that are hard to undo, such as closing a
 * problem or marking it solved. The confirm button names what will happen,
 * and Cancel has focus first, so pressing Enter never confirms by accident.
 */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  busy = false,
}: {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: ReactNode
  description: ReactNode
  confirmLabel: string
  busy?: boolean
}) {
  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!busy) onClose()
      }}
      title={title}
      description={description}
      footer={
        <>
          <Button onClick={onClose} disabled={busy} data-autofocus>
            Cancel
          </Button>
          <Button variant="primary" onClick={onConfirm} disabled={busy}>
            {busy ? `${confirmLabel}…` : confirmLabel}
          </Button>
        </>
      }
    />
  )
}
