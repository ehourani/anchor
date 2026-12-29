import { useState, type FormEvent } from 'react'
import { Anchor, ChevronLeft, CircleCheck, Loader2 } from 'lucide-react'

import { OceanBackdrop } from '@/components/OceanBackdrop'
import {
  requestPasswordReset,
  resendConfirmation,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from './auth'

type Mode = 'signin' | 'signup' | 'reset'

const fieldClass =
  'w-full rounded-xl border border-white/70 bg-white/70 px-4 py-3 text-base text-foreground placeholder:text-foreground/35 shadow-sm backdrop-blur-sm transition-colors focus:border-primary/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/30'

// The Google "G", inline so we don't pull in another icon dependency.
function GoogleMark() {
  return (
    <svg viewBox="0 0 18 18" className="size-[18px]" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.81.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z"
      />
    </svg>
  )
}

const headings: Record<Mode, { title: string; body: string }> = {
  signin: {
    title: 'Welcome back',
    body: 'Your toolkit is right where you left it.',
  },
  signup: {
    title: 'Create your space',
    body: 'A calm, private home for your coping skills.',
  },
  reset: {
    title: 'Reset your password',
    body: 'We’ll email you a link to choose a new one.',
  },
}

const submitLabels: Record<Mode, string> = {
  signin: 'Sign in',
  signup: 'Create account',
  reset: 'Send reset link',
}

export function AuthScreen({
  initialMode = 'signin',
  initialError,
  onBack,
}: {
  initialMode?: Mode
  // Shown on arrival, e.g. when an email link had expired.
  initialError?: string
  // Back to the landing page; omitted where there's nothing to go back to
  // (the installed app opens straight to sign-in).
  onBack?: () => void
} = {}) {
  const [mode, setMode] = useState<Mode>(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(initialError ?? null)
  const [notice, setNotice] = useState<string | null>(null)
  // The address waiting on a confirmation email, so it can be sent again.
  const [unconfirmed, setUnconfirmed] = useState<string | null>(null)
  // After sign-up, the address the confirmation email went to; swaps the form
  // for the "Confirmation email sent" view.
  const [sentTo, setSentTo] = useState<string | null>(null)

  const isSignup = mode === 'signup'
  const isReset = mode === 'reset'

  const switchMode = (next: Mode) => {
    setMode(next)
    setError(null)
    setNotice(null)
    setUnconfirmed(null)
    setSentTo(null)
  }

  const handleResend = async () => {
    if (busy || !unconfirmed) return
    setError(null)
    setBusy(true)
    try {
      await resendConfirmation(unconfirmed)
      setNotice(
        'We’ve sent it again. It can take a minute or two, and it’s worth checking spam.',
      )
    } catch (err) {
      setError(messageFor(err))
    } finally {
      setBusy(false)
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setError(null)
    setNotice(null)
    setUnconfirmed(null)
    setBusy(true)
    try {
      if (isReset) {
        await requestPasswordReset(email)
        // The same words whether or not the email has an account.
        setNotice(
          'If there’s an account for that email, a reset link is on its way. It can take a minute or two, and it’s worth checking spam.',
        )
        setBusy(false)
      } else if (isSignup) {
        const { needsConfirmation } = await signUpWithEmail(email, password)
        if (needsConfirmation) {
          setUnconfirmed(email)
          setSentTo(email)
          setBusy(false)
        }
      } else {
        await signInWithEmail(email, password)
      }
      // On sign-in the auth listener swaps this screen for the home screen;
      // no navigation needed here.
    } catch (err) {
      if (isNotConfirmed(err)) setUnconfirmed(email)
      setError(messageFor(err))
      setBusy(false)
    }
  }

  const handleGoogle = async () => {
    if (busy) return
    setError(null)
    setNotice(null)
    setBusy(true)
    try {
      await signInWithGoogle()
      // The browser is redirecting to Google now.
    } catch (err) {
      setError(messageFor(err))
      setBusy(false)
    }
  }

  return (
    <div className="relative flex min-h-[100dvh] flex-col items-center justify-center px-5 py-10">
      <OceanBackdrop />

      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="absolute left-5 top-[calc(1.5rem+env(safe-area-inset-top))] flex items-center gap-1 rounded-full bg-white/55 py-1.5 pl-2 pr-3.5 text-sm font-medium text-foreground/75 backdrop-blur-sm transition-colors hover:bg-white/85 hover:text-foreground"
        >
          <ChevronLeft className="size-4" />
          Back
        </button>
      )}

      {sentTo ? (
        <div key="sent" className="animate-fade-rise w-full max-w-sm">
          <div className="mb-7 flex flex-col items-center text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-primary/15 text-primary">
              <CircleCheck className="size-8" strokeWidth={1.75} />
            </span>
            <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-foreground">
              Confirmation email sent
            </h1>
            <p className="mt-1.5 text-[0.95rem] text-foreground/60">
              We sent a link to{' '}
              <span className="font-semibold text-foreground/80">{sentTo}</span>
              . Tap it to finish creating your account.
            </p>
          </div>

          <div className="space-y-3 rounded-3xl border border-white/60 bg-white/55 p-6 shadow-[0_20px_50px_-20px_hsl(200_50%_40%_/_0.35)] backdrop-blur-md">
            <p className="text-sm text-foreground/65">
              It can take a minute or two, and it’s worth checking spam.
            </p>
            {error && (
              <p
                role="alert"
                className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
              >
                {error}
              </p>
            )}
            {notice && (
              <p
                role="status"
                className="rounded-xl bg-primary/10 px-3.5 py-2.5 text-sm text-primary"
              >
                {notice}
              </p>
            )}
            <button
              type="button"
              onClick={handleResend}
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/70 bg-white/80 py-3 text-[0.95rem] font-semibold text-foreground shadow-sm transition-colors hover:bg-white disabled:opacity-60"
            >
              {busy && <Loader2 className="size-4 animate-spin" />}
              Resend email
            </button>
          </div>

          <p className="mt-6 text-center text-sm text-foreground/60">
            Confirmed it already?{' '}
            <button
              type="button"
              onClick={() => switchMode('signin')}
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              Sign in
            </button>
          </p>
        </div>
      ) : (
        <div className="animate-fade-rise w-full max-w-sm">
          {/* Brand */}
          <div className="mb-7 flex flex-col items-center text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/15 text-primary">
              <Anchor className="size-7" />
            </span>
            <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-foreground">
              {headings[mode].title}
            </h1>
            <p className="mt-1.5 text-[0.95rem] text-foreground/60">
              {headings[mode].body}
            </p>
          </div>

          {/* Card */}
          <div className="rounded-3xl border border-white/60 bg-white/55 p-6 shadow-[0_20px_50px_-20px_hsl(200_50%_40%_/_0.35)] backdrop-blur-md">
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-sm font-medium text-foreground/70"
                >
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={fieldClass}
                />
              </div>

              {!isReset && (
                <div>
                  <div className="mb-1.5 flex items-baseline justify-between">
                    <label
                      htmlFor="password"
                      className="block text-sm font-medium text-foreground/70"
                    >
                      Password
                    </label>
                    {!isSignup && (
                      <button
                        type="button"
                        onClick={() => switchMode('reset')}
                        className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <input
                    id="password"
                    type="password"
                    autoComplete={
                      isSignup ? 'new-password' : 'current-password'
                    }
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      isSignup ? 'At least 6 characters' : '••••••••'
                    }
                    className={fieldClass}
                  />
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
                >
                  {error}
                </p>
              )}
              {notice && (
                <p
                  role="status"
                  className="rounded-xl bg-primary/10 px-3.5 py-2.5 text-sm text-primary"
                >
                  {notice}
                </p>
              )}
              {unconfirmed && (
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={busy}
                  className="w-full rounded-xl border border-white/70 bg-white/80 py-2.5 text-sm font-semibold text-foreground shadow-sm transition-colors hover:bg-white disabled:opacity-60"
                >
                  Resend confirmation email
                </button>
              )}

              <button
                type="submit"
                disabled={busy}
                className="mt-1 w-full rounded-xl bg-primary py-3 text-[0.95rem] font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:opacity-60"
              >
                {busy ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="size-4 animate-spin" />
                    One moment…
                  </span>
                ) : (
                  submitLabels[mode]
                )}
              </button>
            </form>

            {!isReset && (
              <>
                {/* Divider */}
                <div className="my-5 flex items-center gap-3 text-xs text-foreground/40">
                  <span className="h-px flex-1 bg-foreground/10" />
                  or
                  <span className="h-px flex-1 bg-foreground/10" />
                </div>

                <button
                  type="button"
                  onClick={handleGoogle}
                  disabled={busy}
                  className="flex w-full items-center justify-center gap-3 rounded-xl border border-white/70 bg-white/80 py-3 text-[0.95rem] font-semibold text-foreground shadow-sm transition-colors hover:bg-white disabled:opacity-60"
                >
                  <GoogleMark />
                  Continue with Google
                </button>
              </>
            )}
          </div>

          {/* Mode toggle */}
          <p className="mt-6 text-center text-sm text-foreground/60">
            {isReset
              ? 'Remembered it?'
              : isSignup
                ? 'Already have an account?'
                : 'New here?'}{' '}
            <button
              type="button"
              onClick={() =>
                switchMode(isSignup || isReset ? 'signin' : 'signup')
              }
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              {isSignup || isReset ? 'Sign in' : 'Create an account'}
            </button>
          </p>
        </div>
      )}
    </div>
  )
}

const isNotConfirmed = (err: unknown) =>
  /email not confirmed/i.test(err instanceof Error ? err.message : String(err))

// Soften the SDK's error wording into something gentle and plain.
function messageFor(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err)
  if (isNotConfirmed(err)) {
    return 'Please confirm your email first. The link is in the email we sent when you signed up.'
  }
  if (/rate limit|only request this after|too many/i.test(raw)) {
    return 'We’ve sent a few emails already. Please wait a minute, then try again.'
  }
  if (/invalid login credentials/i.test(raw)) {
    return "That email and password don't match. Want to try again?"
  }
  if (/already registered|already exists/i.test(raw)) {
    return 'There’s already an account with this email — try signing in.'
  }
  if (/password should be at least/i.test(raw)) {
    return 'Please choose a password with at least 6 characters.'
  }
  return raw || 'Something went wrong. Please try again.'
}
