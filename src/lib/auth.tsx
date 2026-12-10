import type { User } from '@supabase/supabase-js'
import { useSyncExternalStore } from 'react'
import { supabase } from './supabase'

// The sign-in dialog, header button and inline prompts are in src/features/auth.

// One auth state for the whole app. Every component agrees on who is signed
// in, and a screen opened later starts from what is already known instead of
// from "signed out". `ready` is false only until Supabase has read the saved
// session on page load, which takes a network round trip when it has expired.
type Auth = { user: User | null; ready: boolean }
let auth: Auth = { user: null, ready: false }
const listeners = new Set<() => void>()

function set(user: User | null) {
  auth = { user, ready: true }
  listeners.forEach((l) => l())
}

// Fires once with the saved session (or none), then on every sign-in and sign-out.
supabase.auth.onAuthStateChange((_event, session) => set(session?.user ?? null))
// The server's copy of the account. If the session was ended elsewhere, Supabase
// drops it and the listener above hears the sign-out, so a failure changes nothing here.
supabase.auth.getUser().then(
  ({ data, error }) => {
    if (!error && data.user.id === auth.user?.id) set(data.user)
  },
  () => {},
)

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
const get = () => auth

export function useUser(): User | null {
  return useSyncExternalStore(subscribe, get).user
}

/**
 * False while it isn't known yet whether anyone is signed in. Until then show
 * a placeholder, not the signed-out state: that would flash for someone signed in.
 */
export function useAuthReady(): boolean {
  return useSyncExternalStore(subscribe, get).ready
}
