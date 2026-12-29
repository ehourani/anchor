import { useState, type FormEvent } from 'react'
import { KeyRound, Loader2 } from 'lucide-react'

import { updatePassword } from './auth'

const inputClass =
  'w-full rounded-xl border border-border bg-white/70 p-3 text-base text-foreground placeholder:text-foreground/40 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20'

// New password + confirm, shared by Account's "Change password" and the
// set-new-password screen a reset link opens.
export function NewPasswordForm({
  submitLabel = 'Update password',
  onSaved,
}: {
  submitLabel?: string
  // Called after the password is saved. Without it, the form clears and
  // confirms in place.
  onSaved?: () => void
}) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  )

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setMessage(null)
    if (password.length < 6) {
      setMessage({ ok: false, text: 'Please choose at least 6 characters.' })
      return
    }
    if (password !== confirm) {
      setMessage({ ok: false, text: "Those passwords don't match." })
      return
    }
    setSaving(true)
    try {
      await updatePassword(password)
      if (onSaved) {
        onSaved()
        return
      }
      setPassword('')
      setConfirm('')
      setMessage({ ok: true, text: 'Your password has been updated.' })
    } catch (err) {
      setMessage({ ok: false, text: messageFor(err) })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} className="space-y-2.5">
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="New password"
        aria-label="New password"
        autoComplete="new-password"
        className={inputClass}
      />
      <input
        type="password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        placeholder="Confirm new password"
        aria-label="Confirm new password"
        autoComplete="new-password"
        className={inputClass}
      />
      {message && (
        <p
          role={message.ok ? 'status' : 'alert'}
          className={`text-sm ${message.ok ? 'text-primary' : 'text-destructive'}`}
        >
          {message.text}
        </p>
      )}
      <button
        type="submit"
        disabled={saving || !password || !confirm}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:opacity-50"
      >
        {saving ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <KeyRound className="size-4" />
        )}
        {submitLabel}
      </button>
    </form>
  )
}

function messageFor(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err)
  if (/different from the old password/i.test(raw)) {
    return 'That’s your current password. Please choose a new one.'
  }
  return "We couldn't update your password just now. Try again in a moment."
}
