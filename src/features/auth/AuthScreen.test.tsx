import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { AuthScreen } from './AuthScreen'
import { SetNewPasswordScreen } from './SetNewPasswordScreen'
import * as auth from './auth'
import { parseAuthRedirect, redirectErrorMessage } from '@/lib/authRedirect'

vi.mock('./auth', () => ({
  signInWithEmail: vi.fn(),
  signUpWithEmail: vi.fn(),
  signInWithGoogle: vi.fn(),
  signOut: vi.fn(async () => {}),
  resendConfirmation: vi.fn(async () => {}),
  requestPasswordReset: vi.fn(async () => {}),
  updatePassword: vi.fn(async () => {}),
}))

const mocked = vi.mocked(auth)

beforeEach(() => {
  vi.clearAllMocks()
})

describe('forgot password', () => {
  it('sends a reset link and answers the same way whether or not the account exists', async () => {
    const user = userEvent.setup()
    render(<AuthScreen />)

    await user.click(screen.getByRole('button', { name: 'Forgot password?' }))
    expect(screen.getByRole('heading', { name: 'Reset your password' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Password')).toBeNull()
    expect(screen.queryByRole('button', { name: /Google/ })).toBeNull()

    await user.type(screen.getByLabelText('Email'), 'sam@example.com')
    await user.click(screen.getByRole('button', { name: 'Send reset link' }))

    expect(mocked.requestPasswordReset).toHaveBeenCalledWith('sam@example.com')
    expect(screen.getByRole('status')).toHaveTextContent(/If there’s an account for that email/)

    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
  })

  it('softens a rate limit', async () => {
    mocked.requestPasswordReset.mockRejectedValueOnce(new Error('email rate limit exceeded'))
    const user = userEvent.setup()
    render(<AuthScreen />)
    await user.click(screen.getByRole('button', { name: 'Forgot password?' }))
    await user.type(screen.getByLabelText('Email'), 'sam@example.com')
    await user.click(screen.getByRole('button', { name: 'Send reset link' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/wait a minute/)
  })
})

describe('email confirmation', () => {
  it('after sign-up, says to check email and can send it again', async () => {
    mocked.signUpWithEmail.mockResolvedValueOnce({ needsConfirmation: true })
    const user = userEvent.setup()
    render(<AuthScreen initialMode="signup" />)

    await user.type(screen.getByLabelText('Email'), 'sam@example.com')
    await user.type(screen.getByLabelText('Password'), 'harbor-lights')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    // The form gives way to a clear "sent" view, so nothing looks stuck.
    expect(screen.getByRole('heading', { name: 'Confirmation email sent' })).toBeInTheDocument()
    expect(screen.getByText('sam@example.com')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Create account' })).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Resend email' }))
    expect(mocked.resendConfirmation).toHaveBeenCalledWith('sam@example.com')
    expect(screen.getByRole('status')).toHaveTextContent(/sent it again/)

    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveValue('sam@example.com')
  })

  it('signing in before confirming explains it and offers a resend', async () => {
    mocked.signInWithEmail.mockRejectedValueOnce(new Error('Email not confirmed'))
    const user = userEvent.setup()
    render(<AuthScreen />)

    await user.type(screen.getByLabelText('Email'), 'sam@example.com')
    await user.type(screen.getByLabelText('Password'), 'harbor-lights')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(screen.getByRole('alert')).toHaveTextContent(/confirm your email first/)
    await user.click(screen.getByRole('button', { name: 'Resend confirmation email' }))
    expect(mocked.resendConfirmation).toHaveBeenCalledWith('sam@example.com')
  })

  it('shows why an email link did not work', () => {
    render(<AuthScreen initialError={redirectErrorMessage('otp_expired')} />)
    expect(screen.getByRole('alert')).toHaveTextContent(/expired or was already used/)
  })
})

describe('set a new password from a reset link', () => {
  it('checks the two entries match, saves, then continues into the app', async () => {
    const onDone = vi.fn()
    const user = userEvent.setup()
    render(<SetNewPasswordScreen onDone={onDone} />)
    expect(screen.getByRole('link', { name: /National Alliance for Eating Disorders/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /988 Suicide & Crisis Lifeline/ })).toBeInTheDocument()

    await user.type(screen.getByLabelText('New password'), 'harbor-lights')
    await user.type(screen.getByLabelText('Confirm new password'), 'harbor-light')
    await user.click(screen.getByRole('button', { name: 'Save new password' }))
    expect(screen.getByRole('alert')).toHaveTextContent("Those passwords don't match.")
    expect(mocked.updatePassword).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText('Confirm new password'), 's')
    await user.click(screen.getByRole('button', { name: 'Save new password' }))
    expect(mocked.updatePassword).toHaveBeenCalledWith('harbor-lights')
    expect(screen.getByRole('heading', { name: 'You’re all set' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Continue to Anchor' }))
    expect(onDone).toHaveBeenCalled()
  })
})

describe('parseAuthRedirect', () => {
  it('reads a recovery link and an expired link', () => {
    expect(parseAuthRedirect('#access_token=x&type=recovery')).toEqual({
      type: 'recovery',
      error: null,
    })
    expect(
      parseAuthRedirect('#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid'),
    ).toEqual({ type: null, error: 'otp_expired' })
    expect(parseAuthRedirect('')).toEqual({ type: null, error: null })
  })
})
