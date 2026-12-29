import { useState } from 'react'
import { Anchor } from 'lucide-react'

import { OceanBackdrop } from '@/components/OceanBackdrop'
import { SupportLinks } from '@/features/crisis/SupportLinks'
import { signOut } from './auth'
import { NewPasswordForm } from './NewPasswordForm'

// Where a reset-password link lands. The link has already signed them in;
// here they choose the new password, then carry on into the app.
export function SetNewPasswordScreen({ onDone }: { onDone: () => void }) {
  const [saved, setSaved] = useState(false)

  return (
    <div className="relative flex min-h-[100dvh] flex-col items-center justify-center px-5 py-10">
      <OceanBackdrop />

      <div className="animate-fade-rise w-full max-w-sm">
        <div className="mb-7 flex flex-col items-center text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/15 text-primary">
            <Anchor className="size-7" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-foreground">
            {saved ? 'You’re all set' : 'Choose a new password'}
          </h1>
          <p className="mt-1.5 text-[0.95rem] text-foreground/60">
            {saved
              ? 'Your new password is saved. Use it next time you sign in.'
              : 'Pick something you’ll remember. You’ll use it to sign in from now on.'}
          </p>
        </div>

        <div className="rounded-3xl border border-white/60 bg-white/55 p-6 shadow-[0_20px_50px_-20px_hsl(200_50%_40%_/_0.35)] backdrop-blur-md">
          {saved ? (
            <button
              type="button"
              onClick={onDone}
              className="w-full rounded-xl bg-primary py-3 text-[0.95rem] font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
            >
              Continue to Anchor
            </button>
          ) : (
            <NewPasswordForm
              submitLabel="Save new password"
              onSaved={() => setSaved(true)}
            />
          )}
        </div>

        {!saved && (
          <p className="mt-6 text-center text-sm text-foreground/60">
            Didn’t ask for this?{' '}
            <button
              type="button"
              onClick={() => signOut().catch(() => {})}
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              Sign out
            </button>
          </p>
        )}

        {/* Support stays reachable on every signed-in screen. */}
        <section className="mt-8" aria-label="If you need to talk to someone now">
          <p className="mb-2 text-sm font-medium text-foreground/60">
            If you need to talk to someone now
          </p>
          <SupportLinks />
        </section>
      </div>
    </div>
  )
}
