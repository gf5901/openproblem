import type { User } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { supabase } from './supabase'

export function useUser(): User | null {
  const [user, setUser] = useState<User | null>(null)
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setUser(s?.user ?? null))
    return () => data.subscription.unsubscribe()
  }, [])
  return user
}

// Inline magic-link form: no browser prompt() or alert() dialogs.
export function AuthButton() {
  const user = useUser()
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [note, setNote] = useState<string | null>(null)

  if (user)
    return (
      <button type="button" className="btn-secondary btn-compact" onClick={() => supabase.auth.signOut()}>
        Sign out
      </button>
    )
  if (!open)
    return (
      <button type="button" className="btn-secondary btn-compact" onClick={() => setOpen(true)}>
        Sign in
      </button>
    )
  return (
    <form
      className="signin"
      onSubmit={async (e) => {
        e.preventDefault()
        setNote(null)
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: { emailRedirectTo: location.origin + location.pathname },
        })
        setNote(error ? error.message : 'Check your email for a sign-in link.')
      }}
    >
      <input
        type="email"
        required
        placeholder="you@example.com"
        aria-label="Email address"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <button type="submit" className="btn-primary btn-compact">
        Send link
      </button>
      {note && <span className="signin-note">{note}</span>}
    </form>
  )
}
