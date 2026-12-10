import { createContext, useContext } from 'react'

/** Opens the sign-in dialog. `reason` says why, e.g. "Sign in to pledge." */
export type OpenSignIn = (reason?: string) => void

export const SignInContext = createContext<OpenSignIn | null>(null)

export function useSignIn(): OpenSignIn {
  const open = useContext(SignInContext)
  if (!open) throw new Error('useSignIn needs a <SignInProvider> above it')
  return open
}
