import {
  type InputHTMLAttributes,
  type ReactElement,
  type ReactNode,
  cloneElement,
  useId,
} from 'react'

type ControlProps = { id?: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }

/**
 * Label above one control, with an optional hint and error. Links them to
 * the control with id, aria-describedby and aria-invalid, so callers never
 * wire ids by hand. Inputs, textareas and selects are plain elements:
 * index.css styles them.
 */
export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: ReactNode
  hint?: ReactNode
  error?: ReactNode
  children: ReactElement<ControlProps>
}) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      {cloneElement(children, {
        id,
        'aria-describedby': [hintId, errorId].filter(Boolean).join(' ') || undefined,
        'aria-invalid': error ? true : undefined,
      })}
      {hint && (
        <span className="text-muted ui-field-hint" id={hintId}>
          {hint}
        </span>
      )}
      {error && (
        <span className="ui-field-error" id={errorId} role="alert">
          {error}
        </span>
      )}
    </div>
  )
}

/** Number input with a "$" in front, for amounts in dollars. */
export function MoneyInput(props: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  return (
    <span className="currency-input">
      <span className="currency-prefix" aria-hidden="true">
        $
      </span>
      <input type="number" inputMode="decimal" {...props} />
    </span>
  )
}
