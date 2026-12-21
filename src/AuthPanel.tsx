import { useState, type FormEvent } from 'react'
import { supabase } from './lib/supabase'
import { getBackendErrorMessage } from './lib/errorMessage'

type AuthPanelProps = {
  onClose: () => void
  onSignedIn: () => void
}

function AuthPanel({ onClose, onSignedIn }: AuthPanelProps) {
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [canResendConfirmation, setCanResendConfirmation] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    setIsSubmitting(true)
    setMessage('')
    setError('')
    setCanResendConfirmation(false)

    try {
      if (mode === 'sign-up') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: window.location.origin },
        })
        if (signUpError) throw signUpError
        if (data.session) {
          onSignedIn()
        } else {
          setMessage('Account created. Sign in with your email and password.')
          setMode('sign-in')
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
        if (signInError) {
          if (/email not confirmed/i.test(signInError.message)) {
            setCanResendConfirmation(true)
            setError('Confirm your email before signing in. Use the link in your inbox or request a new one below.')
            return
          }
          throw signInError
        }
        onSignedIn()
      }
    } catch (caught) {
      const errorMessage = getBackendErrorMessage(caught, 'Something went wrong. Please try again.')
      if (mode === 'sign-up' && /user already registered|email rate limit exceeded/i.test(errorMessage)) {
        setMode('sign-in')
        setCanResendConfirmation(false)
        setError('An account with this email already exists. Sign in with your password.')
      } else {
        setError(errorMessage)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  async function resendConfirmation() {
    if (!supabase) return
    if (!email.trim()) {
      setError('Enter your email address first.')
      return
    }

    setIsSubmitting(true)
    setError('')
    setMessage('')
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: { emailRedirectTo: window.location.origin },
      })
      if (resendError) throw resendError
      setMessage('A new confirmation link was requested. Check your inbox and spam folder.')
      setCanResendConfirmation(false)
    } catch (caught) {
      setError(getBackendErrorMessage(caught, 'Could not resend the confirmation email. Please try again.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <header className="builder-header">
        <button className="builder-back" type="button" onClick={onClose}>&lt;- Back to Next Wave</button>
        <a className="builder-brand" href="#auth">nextwave <span>/ your account</span></a>
        <span />
      </header>

      <section className="auth-card">
        <p className="eyebrow">YOUR WORK, ALL IN ONE PLACE</p>
        <h1>{mode === 'sign-in' ? 'Welcome back.' : 'Make a little space.'}</h1>
        <p className="auth-intro">{mode === 'sign-in' ? 'Sign in to continue to your Next Wave portfolio.' : 'Create an account to keep your portfolio and work together.'}</p>

        {supabase ? (
          <form className="auth-form" onSubmit={submit}>
            <label className="field-label">Email address
              <input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
            </label>
            <label className="field-label">Password
              <input type="password" autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'} required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" />
            </label>
            {error && <p className="auth-message auth-error" role="alert">{error}</p>}
            {message && <p className="auth-message" role="status">{message}</p>}
            {canResendConfirmation && <button className="auth-resend" type="button" disabled={isSubmitting} onClick={() => { void resendConfirmation() }}>
              Resend confirmation email <span aria-hidden="true">-&gt;</span>
            </button>}
            <button className="button button-primary auth-submit" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Please wait...' : mode === 'sign-in' ? 'Sign in' : 'Create account'}
              {!isSubmitting && <span aria-hidden="true">-&gt;</span>}
            </button>
          </form>
        ) : (
          <div className="auth-setup-note">
            <h2>One setup step first</h2>
            <p>Connect a Supabase project by adding its URL and publishable key to <code>.env.local</code>. The setup guide has the exact steps.</p>
            <a href="https://supabase.com/docs/guides/getting-started/quickstarts/reactjs" target="_blank" rel="noreferrer">Supabase React setup guide <span aria-hidden="true">-&gt;</span></a>
          </div>
        )}

        {supabase && <p className="auth-switch">
          {mode === 'sign-in' ? 'New to Next Wave?' : 'Already have an account?'}{' '}
          <button type="button" onClick={() => { setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in'); setError(''); setMessage(''); setCanResendConfirmation(false) }}>
            {mode === 'sign-in' ? 'Create an account' : 'Sign in'}
          </button>
        </p>}
      </section>
    </main>
  )
}

export default AuthPanel
