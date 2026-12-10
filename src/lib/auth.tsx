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

export function AuthButton() {
  const user = useUser()
  if (user)
    return (
      <button type="button" onClick={() => supabase.auth.signOut()}>
        Sign out {user.email}
      </button>
    )
  return (
    <button
      type="button"
      onClick={async () => {
        const email = prompt('Email for a sign-in link')
        if (!email) return
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: { emailRedirectTo: location.origin + location.pathname },
        })
        alert(error ? error.message : 'Check your email for the sign-in link.')
      }}
    >
      Sign in
    </button>
  )
}
