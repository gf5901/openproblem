import { useSyncExternalStore } from 'react'
import { cx } from './cx'
import { relativeTime } from './format'

// One clock for every <Time> on the page, ticking while any is mounted.
const TICK = 30_000
const listeners = new Set<() => void>()
let timer: ReturnType<typeof setInterval> | undefined

function subscribe(listener: () => void) {
  listeners.add(listener)
  timer ??= setInterval(() => listeners.forEach((l) => l()), TICK)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) {
      clearInterval(timer)
      timer = undefined
    }
  }
}
// Rounded, so the value is stable between renders until the next tick.
const getNow = () => Math.floor(Date.now() / TICK) * TICK

/**
 * When something happened, relative to now ("5 min. ago"), kept up to date.
 * The full date and time show on hover and go to screen readers via dateTime.
 */
export function Time({ value, className }: { value: string; className?: string }) {
  const now = useSyncExternalStore(subscribe, getNow)
  const date = new Date(value)
  return (
    <time
      dateTime={value}
      title={date.toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      })}
      className={cx('ui-time', className)}
    >
      {relativeTime(date, now)}
    </time>
  )
}
