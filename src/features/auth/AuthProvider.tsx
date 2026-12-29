import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'

import { supabase } from '@/lib/supabase'
import { getAuthRedirect } from '@/lib/authRedirect'

type AuthState = {
  session: Session | null
  user: User | null
  // True only on first load while we restore any existing session, so the app
  // can hold on a calm splash instead of flashing the auth screen.
  loading: boolean
  // True after a reset-password link signs someone in, until they've set a
  // new password (or left); the app shows the set-new-password screen.
  recovering: boolean
  endRecovery: () => void
  // An auth email link that was expired, already used, or refused.
  linkError: string | null
}

const AuthContext = createContext<AuthState | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  // Read from the URL too: the PASSWORD_RECOVERY event can fire before this
  // component subscribes.
  const [recovering, setRecovering] = useState(
    () => getAuthRedirect().type === 'recovery',
  )
  const [linkError] = useState(() => getAuthRedirect().error)

  useEffect(() => {
    // Restore an existing session on load (also catches the OAuth redirect
    // and auth email links landing back here).
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })

    // Stay in sync with sign-in / sign-out / token refresh, and across tabs.
    const { data: sub } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === 'PASSWORD_RECOVERY') setRecovering(true)
      if (event === 'SIGNED_OUT') setRecovering(false)
      setSession(next)
      setLoading(false)
    })

    return () => sub.subscription.unsubscribe()
  }, [])

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        loading,
        recovering,
        endRecovery: () => setRecovering(false),
        linkError,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
