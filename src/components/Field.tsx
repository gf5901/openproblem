import {
  type InputHTMLAttributes,
  type ReactElement,
  type ReactNode,
  type SelectHTMLAttributes,
  cloneElement,
  useId,
} from 'react'
import { Chevron, Search } from './icons'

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

/**
 * The browser's own <select>, with the house chevron: right for a list of
 * plain text options, and phones show their own picker. For options with a
 * swatch or a second line, use <Select>. With `required` and an empty first
 * option, that option reads as a placeholder until something is chosen.
 */
export function NativeSelect(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="ui-native-select">
      <select {...props} />
      <Chevron className="ui-native-select__chevron" />
    </span>
  )
}

/** Search box with a magnifier in front. `label` is read out, not shown: the placeholder says what it searches. */
export function SearchInput({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
}) {
  return (
    <span className="ui-search">
      <Search className="ui-search__icon" />
      <input
        type="search"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        enterKeyHint="search"
        autoComplete="off"
      />
    </span>
  )
}
