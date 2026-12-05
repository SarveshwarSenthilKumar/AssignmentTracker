import { useCallback, useEffect, useRef, useState } from 'react'
import { Link2, RefreshCw, Users } from 'lucide-react'
import { readApiJson } from '../lib/apiResponse'
import CopyTextButton from './CopyTextButton'
import './AccountSignupReferrals.css'

const endpoint = '/api/account/signup-referrals'
const refreshAfterMs = 60_000

export default function AccountSignupReferrals({ token }) {
  const [snapshot, setSnapshot] = useState(null)
  const data = snapshot?.owner === token ? snapshot.data : null
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const controller = useRef(null)
  const lastCheck = useRef(0)

  const request = useCallback(async method => {
    lastCheck.current = Date.now()
    controller.current?.abort()
    const next = new AbortController()
    controller.current = next
    setBusy(method)
    setError('')
    try {
      const response = await fetch(endpoint, { method, cache:'no-store', signal:next.signal, headers:{ Authorization:`Bearer ${token}` } })
      const result = await readApiJson(response)
      if (!response.ok) throw new Error(result.message || 'Could not load your referrals.')
      if (!Number.isSafeInteger(result.signupCount) || typeof result.code !== 'string') throw new Error('The server did not return your referral details.')
      if (!next.signal.aborted) setSnapshot({ owner: token, data: result })
    } catch (failure) {
      if (!next.signal.aborted) setError(failure.message)
    } finally {
      if (!next.signal.aborted) {
        controller.current = null
        setBusy('')
      }
    }
  }, [token])

  useEffect(() => {
    if (!token) return
    request('GET')
    const revalidate = () => {
      if (document.visibilityState === 'visible' && !controller.current && Date.now() - lastCheck.current >= refreshAfterMs) {
        request('GET')
      }
    }
    document.addEventListener('visibilitychange', revalidate)
    return () => {
      document.removeEventListener('visibilitychange', revalidate)
      controller.current?.abort()
    }
  }, [request, token])

  const link = data?.code ? new URL(`#/signup?ref=${encodeURIComponent(data.code)}`, window.location.href).href : ''
  return <section className="account-card signup-referrals" aria-labelledby="signup-referrals-title" aria-busy={!!busy}>
    <div className="signup-referrals-heading">
      <h2 id="signup-referrals-title">Invite someone to AssignmentTracker</h2>
      <span title="Completed account signups through your link"><Users size={16} aria-hidden="true" />{data ? `${data.signupCount.toLocaleString()} ${data.signupCount === 1 ? 'signup' : 'signups'}` : 'Signups'}</span>
    </div>
    <p>Share your personal signup link. People will see who invited them, and their signup will count here once they create an account.</p>
    {error && <p className="signup-referrals-error" role="alert">{error}</p>}
    {link ? <div className="signup-referrals-link">
      <label>Referral link<input type="url" value={link} readOnly onFocus={event => event.target.select()} /></label>
      <CopyTextButton text={link} label="Copy referral link" />
    </div> : data && <button disabled={!!busy} type="button" onClick={() => request('POST')}><Link2 size={16} aria-hidden="true" />{busy === 'POST' ? 'Creating link…' : 'Create referral link'}</button>}
    <div className="signup-referrals-refresh">
      <button type="button" disabled={!!busy} onClick={() => request('GET')}><RefreshCw size={14} aria-hidden="true" />{busy === 'GET' ? 'Checking signups…' : 'Refresh signup count'}</button>
    </div>
  </section>
}
