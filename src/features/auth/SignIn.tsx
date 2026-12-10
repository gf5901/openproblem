import { type FormEvent, type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { Button, Dialog, ErrorMessage, Field, Menu, Skeleton, useToast } from '../../components'
import { useAuthReady, useUser } from '../../lib/auth'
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
      // Back from GitHub or Google: return to the page sign-in started on.
      const back = event === 'SIGNED_IN' ? sessionStorage.getItem(RETURN_KEY) : null
      if (back !== null) {
        sessionStorage.removeItem(RETURN_KEY)
        setTimeout(() => (location.hash = back))
        toast({ title: 'Signed in', description: session?.user.email })
        return
      }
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

const RETURN_KEY = 'signin-return'
// Google's OAuth app (Cloud project openproblem) is published; set false to hide the
// button on the live site (it still shows in local dev).
const GOOGLE_PUBLISHED = true
const ALL_PROVIDERS = [
  { id: 'github', label: 'GitHub' },
  { id: 'google', label: 'Google' },
] as const
const PROVIDERS = ALL_PROVIDERS.filter((p) => p.id !== 'google' || GOOGLE_PUBLISHED || import.meta.env.DEV)

// Supabase Auth error codes for a refused sign-in email, in words a person can act on.
function sendError(code: string | undefined): string {
  if (code === 'over_email_send_rate_limit')
    return 'Too many sign-in emails were sent from this site just now. Try again in about an hour.'
  if (code === 'over_request_rate_limit')
    return 'Too many sign-in attempts from this connection. Try again in a few minutes.'
  if (code === 'email_address_invalid') return 'That email address doesn’t look right. Check it and try again.'
  return "Couldn't send the link. Wait a minute and try again."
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

  // Leaves for the provider; Supabase brings the browser back signed in.
  async function withProvider(provider: (typeof ALL_PROVIDERS)[number]) {
    setError(null)
    sessionStorage.setItem(RETURN_KEY, location.hash)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: provider.id,
      options: { redirectTo: location.origin + location.pathname },
    })
    if (error) {
      sessionStorage.removeItem(RETURN_KEY)
      console.error('sign-in', provider.id, error.message)
      setError(`Couldn't start ${provider.label} sign-in. Try again.`)
    }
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
      console.error('sign-in link', error.code, error.message)
      return setError(sendError(error.code))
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
      description={`${reason ? `${reason} ` : ''}No password needed.`}
    >
      <div className="signin-providers">
        {PROVIDERS.map((p) => (
          <Button key={p.id} onClick={() => withProvider(p)}>
            Continue with {p.label}
          </Button>
        ))}
      </div>
      <p className="signin-or">or get a link by email</p>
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
      <p className="signin-or">
        <a href="#/privacy" onClick={close}>
          Privacy
        </a>
      </p>
    </Dialog>
  )
}

/** Header control: opens the sign-in dialog, or an account menu saying who is signed in. */
export function AuthButton() {
  const user = useUser()
  const ready = useAuthReady()
  const openSignIn = useSignIn()
  const toast = useToast()
  // Not known yet: hold the button's place instead of offering sign-in to someone signed in.
  if (!ready) return <Skeleton shape="pill" width={78} height={34} />
  if (user) {
    const name = user.email?.split('@')[0] ?? 'Account'
    return (
      <Menu
        label={<span>{name}</span>}
        aria-label={`Account: ${name}`}
        heading={user.email ? `Signed in as ${user.email}` : 'Signed in'}
        items={[
          {
            label: 'Sign out',
            onSelect: async () => {
              await supabase.auth.signOut()
              toast({ title: 'Signed out', tone: 'info' })
            },
          },
        ]}
      />
    )
  }
  return (
    <Button size="compact" onClick={() => openSignIn()}>
      Sign in
    </Button>
  )
}

/**
 * Inline prompt where an action needs sign-in: text plus a button that opens the dialog.
 * Until it is known whether anyone is signed in, it holds its place with a placeholder.
 */
export function SignInPrompt({ action }: { action: string }) {
  const openSignIn = useSignIn()
  const ready = useAuthReady()
  if (!ready)
    return (
      <p className="muted" aria-hidden="true">
        <Skeleton shape="pill" width={78} height={34} /> <Skeleton width="9em" />
      </p>
    )
  return (
    <p className="muted">
      <Button variant="secondary" size="compact" onClick={() => openSignIn(`Sign in to ${action}.`)}>
        Sign in
      </Button>{' '}
      to {action}.
    </p>
  )
}
