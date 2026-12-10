import { useId } from 'react'

/**
 * OpenProblem "Open Aperture" mark: a centered geometric O with an open
 * aperture on the right and a sunset keystone aligned flush with the ring.
 * Uses `currentColor` for the ring and CSS tokens for the keystone so it
 * adapts cleanly between Dusk and Day themes.
 */
export function LogoMark({ size = 22, className }: { size?: number; className?: string }) {
  const gradId = useId()
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={gradId} x1="44.5" y1="32" x2="57.7" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--accent-primary)" />
          <stop offset="100%" stopColor="var(--accent-warm)" />
        </linearGradient>
      </defs>
      <path
        d="M 50.23 43.39 A 21.5 21.5 0 1 1 50.23 20.61"
        stroke="currentColor"
        strokeWidth="8.4"
        strokeLinecap="butt"
      />
      <rect x="44.5" y="27.8" width="13.2" height="8.4" rx="1" fill={`url(#${gradId})`} />
    </svg>
  )
}
