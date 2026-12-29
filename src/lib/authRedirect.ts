// What an auth email link (confirm sign-up, reset password) brought back in the
// URL hash. Supabase reads and clears the hash itself, and announces a recovery
// link with a PASSWORD_RECOVERY event that can fire before React subscribes.
// So we take our own reading first: supabase.ts calls captureAuthRedirect()
// before it creates the client.

export type AuthRedirect = {
  // 'recovery' for a reset-password link, 'signup' for a confirmation link.
  type: string | null
  // Set when the link was expired, already used, or otherwise refused.
  error: string | null
}

export function parseAuthRedirect(hash: string): AuthRedirect {
  const params = new URLSearchParams(hash.replace(/^#/, ''))
  const error = params.get('error_code') ?? params.get('error')
  return { type: params.get('type'), error }
}

let captured: AuthRedirect = { type: null, error: null }

export function captureAuthRedirect() {
  if (typeof window === 'undefined') return
  captured = parseAuthRedirect(window.location.hash)
  // Supabase clears a hash it consumes, but leaves an error hash in place.
  if (captured.error) {
    history.replaceState(null, '', window.location.pathname + window.location.search)
  }
}

export function getAuthRedirect(): AuthRedirect {
  return captured
}

// A gentle line for a link that didn't work.
export function redirectErrorMessage(error: string): string {
  if (/expired|otp/i.test(error)) {
    return 'That link has expired or was already used. You can ask for a new one below.'
  }
  return "That link didn't work. You can ask for a new one below."
}
