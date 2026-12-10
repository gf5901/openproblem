import { type FormEvent, type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { Button, Dialog, ErrorMessage, Field, useToast } from '../../components'
import { useUser } from '../../lib/auth'
import { supabase } from '../../lib/supabase'
import { SignInContext, useSignIn } from './signin-context'

/**
 * Provides useSignIn(): any "Sign in to …" prompt opens one dialog, at the
 * moment of intent, instead of sending people to the header. If sign-in
 * completes in another tab (the magic link), the dialog closes itself.
 */
export function SignInProvider({ children }: { children: ReactNode }) {
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState<string | undefined>()
  const openRef = useRef(false)
  useEffect(() => {
    openRef.current = open
  }, [open])

  const openSignIn = useCallback((why?: string) => {
    setReason(why)
    setOpen(true)
  }, [])

  // Only a sign-in that happens while the dialog is open closes it; a
  // session restored on page load is not a fresh sign-in.
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== 'SIGNED_IN' || !openRef.current) return
      setOpen(false)
      toast({ title: 'Signed in', description: session?.user.email })
    })
    return () => data.subscription.unsubscribe()
  }, [toast])

  return (
    <SignInContext.Provider value={openSignIn}>
      {children}
      <SignInDialog open={open} reason={reason} onClose={() => setOpen(false)} />
    </SignInContext.Provider>
  )
}

function SignInDialog({ open, reason, onClose }: { open: boolean; reason?: string; onClose: () => void }) {
  const [email, setEmail] = useState('')
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  function close() {
    onClose()
    setSentTo(null)
    setError(null)
  }

  async function send(e: FormEvent) {
    e.preventDefault()
    if (busy) return // one request at a time: a second one fails on the same new account
    setBusy(true)
    setError(null)
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: location.origin + location.pathname },
    })
    setBusy(false)
    if (error) {
      console.error('sign-in link', error.message)
      return setError("Couldn't send the link. Wait a minute and try again.")
    }
    setSentTo(email)
  }

  if (sentTo)
    return (
      <Dialog
        open={open}
        onClose={close}
        title="Check your email"
        description={
          <>
            We sent a sign-in link to <strong>{sentTo}</strong>. Open it and this page signs you in.
          </>
        }
        footer={
          <>
            <Button onClick={() => setSentTo(null)}>Use a different email</Button>
            <Button variant="primary" onClick={close} data-autofocus>
              Done
            </Button>
          </>
        }
      />
    )

  return (
    <Dialog
      open={open}
      onClose={close}
      title="Sign in"
      description={`${reason ? `${reason} ` : ''}We'll email you a link: no password needed.`}
    >
      <form onSubmit={send} className="ui-stack">
        <Field label="Email">
          <input
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            data-autofocus
          />
        </Field>
        {error && <ErrorMessage>{error}</ErrorMessage>}
        <div className="ui-dialog__footer">
          <Button onClick={close}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={busy}>
            {busy ? 'Sending…' : 'Send sign-in link'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

/** Header control: opens the sign-in dialog, or signs out. */
export function AuthButton() {
  const user = useUser()
  const openSignIn = useSignIn()
  const toast = useToast()
  if (user)
    return (
      <Button
        size="compact"
        title={user.email ? `Signed in as ${user.email}` : undefined}
        onClick={async () => {
          await supabase.auth.signOut()
          toast({ title: 'Signed out', tone: 'info' })
        }}
      >
        Sign out
      </Button>
    )
  return (
    <Button size="compact" onClick={() => openSignIn()}>
      Sign in
    </Button>
  )
}

/** Inline prompt where an action needs sign-in: text plus a button that opens the dialog. */
export function SignInPrompt({ action }: { action: string }) {
  const openSignIn = useSignIn()
  return (
    <p className="muted">
      <Button variant="secondary" size="compact" onClick={() => openSignIn(`Sign in to ${action}.`)}>
        Sign in
      </Button>{' '}
      to {action}.
    </p>
  )
}
