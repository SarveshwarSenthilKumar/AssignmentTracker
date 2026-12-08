import SignupTermsReview from './SignupTermsReview'
import {TERMS_VERSION} from './TermsPage'
import {readApiJson} from '../lib/apiResponse'
import { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { ArrowLeft, ArrowRight, CalendarDays, Check, Clock, Eye, EyeOff, FileText, Layers, Loader2 } from 'lucide-react'
import './AuthPage.css'

export default function Auth({ initialMode = 'signin', referralCode = '' }) {
  const [isLogin, setIsLogin] = useState(initialMode !== 'signup')
  const [termsReviewed,setTermsReviewed]=useState(false),[termsAccepted,setTermsAccepted]=useState(false)
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const [invite, setInvite] = useState(null)

  useEffect(() => {
    if (!referralCode) return
    if (!/^[A-Za-z0-9_-]{32}$/.test(referralCode)) {
      setInvite({ message:'This referral link is unavailable. You can still create an account.' })
      return
    }
    const controller = new AbortController()
    fetch('/api/public/signup-referrals/' + referralCode, { cache:'no-store', signal:controller.signal })
      .then(async response => {
        const data = await readApiJson(response)
        if (!response.ok || typeof data.username !== 'string') throw new Error()
        if (!controller.signal.aborted) setInvite({ username:data.username })
      }).catch(() => {
        if (!controller.signal.aborted) setInvite({ message:'Could not confirm the referral link. You can still create an account.' })
      })
    return () => controller.abort()
  }, [referralCode])


  const handleSubmit = async (e) => {
    e.preventDefault()
    if(loading)return
    if(!isLogin&&(!termsReviewed||!termsAccepted)){setError('Review the Terms and Conditions and agree before creating your account.');return}
    setError('')
    setNotice('')
    setFieldErrors({})
    if (!isLogin && (!password.trim() || new TextEncoder().encode(password).length > 72)) {
      setFieldErrors({ password: 'Use at least 8 characters and at most 72 UTF-8 bytes.' })
      return
    }
    setLoading(true)

    const controller=new AbortController()
    const timeout=setTimeout(()=>controller.abort(),20000)
    try {
      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register'
      const identifier = email.trim()
      const body = isLogin
        ? { identifier, password, rememberMe, ...(/^[^\s@]+@[^\s@]+$/.test(identifier) && { email: identifier.toLowerCase() }) }
        : { username:username.trim(), email:email.trim().toLowerCase(), password,termsReviewed,termsAccepted,termsVersion:TERMS_VERSION, ...(referralCode && { referralCode }) }

      const response = await fetch(endpoint, {
        method: 'POST',
        credentials: 'same-origin',
        signal:controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      const data = await readApiJson(response)
      if (!isLogin && response.ok) {
        setIsLogin(true)
        setPassword('')
        setShowPassword(false)
        setTermsReviewed(false)
        setTermsAccepted(false)
        setNotice(data.message || 'Account created. Sign in to open your workspace.')
        return
      }

      if (!response.ok) {
        if (!isLogin && data.fieldErrors) setFieldErrors(data.fieldErrors)
        if (isLogin && response.status === 400 && data?.message === 'Email and password are required') {
          throw new Error('This backend only supports email sign-in. Use your email or update and restart the backend to sign in with a username.')
        }
        throw new Error((typeof data?.message==='string'&&data.message) || 'Authentication failed')
      }

      if(typeof data?.sessionId!=='string'||!data.sessionId||!data.user||typeof data.user.id!=='string')throw new Error('The sign-in service returned an incomplete response. Restart the backend and try again.')
      login(data.sessionId, data.user)
    } catch (err) {
      setError(err.name==='AbortError'?'Sign-in timed out. Check that the backend and database are running, then try again.':err instanceof TypeError?'Could not reach the sign-in service. Check your connection and that the backend is running.':err.message)
    } finally {
      clearTimeout(timeout)
      setLoading(false)
    }
  }

  function switchMode(nextMode) {
    if (loading || nextMode === isLogin) return
    setIsLogin(nextMode)
    setPassword('')
    setNotice('')
    setFieldErrors({})
    setShowPassword(false)
    setError('')
  }

  return <main className="auth-access">
    <header className="auth-access-nav">
      <a href="#/welcome" className="auth-access-brand"><span><Layers size={20} aria-hidden="true" /></span>AssignmentTracker</a>
      <a href="#/welcome" className="auth-access-back"><ArrowLeft size={16} aria-hidden="true" /> Back to home</a>
    </header>

    <div className="auth-access-layout">
      <section className="auth-access-panel" aria-labelledby="auth-title">
        <div className="auth-access-switch" role="group" aria-label="Account access">
          <button type="button" aria-pressed={isLogin} disabled={loading} onClick={() => switchMode(true)}>Sign in</button>
          <button type="button" aria-pressed={!isLogin} disabled={loading} onClick={() => switchMode(false)}>Sign up</button>
        </div>
        <h1 id="auth-title">{isLogin ? 'Sign in to your workspace' : 'Create your account'}</h1>
        <p className="auth-access-description">{isLogin ? 'Open your assignments, files, and study plans.' : 'Give your next assignment a place to start.'}</p>

        {!isLogin && referralCode && <p className="auth-access-invite" role="status">
          {invite?.username ? <><strong>{invite.username}</strong> invited you to join AssignmentTracker.</> : invite?.message || 'Checking your invitation…'}
        </p>}
        {notice && <p role="status" className="auth-access-feedback">{notice}</p>}
        {error && <p role="alert" className="auth-access-feedback is-error">{error}</p>}

        <form onSubmit={handleSubmit} className="auth-access-form" aria-busy={loading}>
          {!isLogin && <div className="auth-access-field">
            <label htmlFor="auth-username">Username</label>
            <input type="text" id="auth-username" name="username" autoComplete="username" maxLength={80}
              aria-invalid={!!fieldErrors.username} aria-describedby={fieldErrors.username ? 'auth-username-error' : undefined}
              value={username} onChange={event => { setUsername(event.target.value); setFieldErrors(previous => ({ ...previous, username: undefined })) }}
              placeholder="Choose a username" required />
            {fieldErrors.username && <p id="auth-username-error" className="auth-access-field-error">{fieldErrors.username}</p>}
          </div>}

          <div className="auth-access-field">
            <label htmlFor="auth-email">{isLogin ? 'Username or email' : 'Email'}</label>
            <input type={isLogin ? 'text' : 'email'} id="auth-email" name={isLogin ? 'identifier' : 'email'}
              autoComplete={isLogin ? 'username' : 'email'} maxLength={isLogin ? 320 : 254}
              aria-invalid={!!fieldErrors.email} aria-describedby={fieldErrors.email ? 'auth-email-error' : undefined}
              autoCapitalize="none" spellCheck={false} value={email}
              onChange={event => { setEmail(event.target.value); setFieldErrors(previous => ({ ...previous, email: undefined })) }}
              placeholder={isLogin ? 'Enter your username or email' : 'you@example.com'} required />
            {fieldErrors.email && <p id="auth-email-error" className="auth-access-field-error">{fieldErrors.email}</p>}
          </div>

          <div className="auth-access-field">
            <label htmlFor="auth-password">Password</label>
            <div className="auth-access-password">
              <input type={showPassword ? 'text' : 'password'} id="auth-password" name="password"
                autoComplete={isLogin ? 'current-password' : 'new-password'} value={password}
                aria-invalid={!!fieldErrors.password}
                aria-describedby={fieldErrors.password ? 'auth-password-error' : !isLogin ? 'auth-password-help' : undefined}
                onChange={event => { setPassword(event.target.value); setFieldErrors(previous => ({ ...previous, password: undefined })) }}
                required minLength={isLogin ? undefined : 8} maxLength={isLogin ? 1024 : 72} />
              <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-controls="auth-password"
                title={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(previous => !previous)}>
                {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </div>
            {fieldErrors.password
              ? <p id="auth-password-error" className="auth-access-field-error">{fieldErrors.password}</p>
              : !isLogin && <p id="auth-password-help" className="auth-access-field-help">Use at least 8 characters.</p>}
          </div>

          {!isLogin && <SignupTermsReview reviewed={termsReviewed} accepted={termsAccepted}
            onReviewed={() => setTermsReviewed(true)} onAccepted={setTermsAccepted} disabled={loading} />}
          {isLogin && <label className="auth-access-remember">
            <input type="checkbox" checked={rememberMe} disabled={loading} onChange={event => setRememberMe(event.target.checked)} />
            Keep me signed in on this device
          </label>}

          <button type="submit" className="auth-access-submit" disabled={loading || (!isLogin && (!termsReviewed || !termsAccepted))}>
            {loading ? <><Loader2 className="animate-spin" size={18} aria-hidden="true" />{isLogin ? 'Signing in…' : 'Creating account…'}</>
              : <>{isLogin ? 'Sign in' : 'Create account'}<ArrowRight size={18} aria-hidden="true" /></>}
          </button>
        </form>
        <a className="auth-access-guest" href="#/guest">Continue as guest <ArrowRight size={16} aria-hidden="true" /></a>
        <nav className="auth-access-legal" aria-label="Terms and privacy">
          <a href="#/terms">Terms and Conditions</a><a href="#/privacy">Privacy Policy</a>
        </nav>
      </section>

      <aside className="auth-access-preview" aria-labelledby="auth-preview-title">
        <div className="auth-access-preview-copy">
          <h2 id="auth-preview-title">{isLogin ? 'Pick up where you left off.' : 'Make room for the work.'}</h2>
          <p>Your deadlines, course files, and next study session are all within reach.</p>
        </div>
        <div className="auth-access-preview-card">
          <div className="auth-access-preview-top"><CalendarDays size={17} aria-hidden="true" /><strong>Wednesday</strong><span>Sample week</span></div>
          <div className="auth-access-preview-slot"><Clock size={17} aria-hidden="true" /><div><strong>Outline the lab report</strong><small>11:15 AM · 45 min</small></div></div>
          <div className="auth-access-preview-row"><FileText size={17} aria-hidden="true" /><span>Biology lab packet.pdf</span></div>
          <div className="auth-access-preview-row"><Check size={17} aria-hidden="true" /><span>Review the reference table</span></div>
        </div>
        <a href="#/brochure" className="auth-access-tour">Explore AssignmentTracker <ArrowRight size={16} aria-hidden="true" /></a>
      </aside>
    </div>
  </main>
}
