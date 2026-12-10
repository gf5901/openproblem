import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from 'react'
import { cx } from './cx'

type Variant = 'primary' | 'secondary' | 'plain'
type Size = 'md' | 'compact'

const classes = (variant: Variant, size: Size, className?: string) =>
  cx(variant !== 'plain' && `btn-${variant}`, size === 'compact' && 'btn-compact', className)

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }

/**
 * Primary for the one main action on a surface, secondary for the rest.
 * Defaults to type="button" so it never submits a form by accident.
 */
export function Button({ variant = 'secondary', size = 'md', type = 'button', className, ...rest }: ButtonProps) {
  return <button type={type} className={classes(variant, size, className) || undefined} {...rest} />
}

export type ButtonLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: Variant; size?: Size }

/** Navigation that looks like a button. */
export function ButtonLink({ variant = 'secondary', size = 'md', className, ...rest }: ButtonLinkProps) {
  return <a className={classes(variant, size, className) || undefined} {...rest} />
}

export type ToggleButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> & {
  pressed: boolean
  tone: 'verified' | 'disputed'
}

/** Verify / Dispute pill. Exposes its state with aria-pressed. */
export function ToggleButton({ pressed, tone, className, ...rest }: ToggleButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={cx('btn-verdict', pressed && `btn-verdict--${tone}`, className)}
      {...rest}
    />
  )
}
