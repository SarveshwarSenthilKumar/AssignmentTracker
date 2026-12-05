import { useEffect, useRef, useState } from 'react'
import { Link2, RefreshCw, Users } from 'lucide-react'
import { readApiJson } from '../lib/apiResponse'
import CopyTextButton from './CopyTextButton'
import './AccountSignupReferrals.css'

const endpoint = '/api/account/signup-referrals'

export default function AccountSignupReferrals({ token }) {
  const [data, setData] = useState(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const controller = useRef(null)

  async function request(method) {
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
      if (!next.signal.aborted) setData(result)
    } catch (failure) {
      if (!next.signal.aborted) setError(failure.message)
    } finally {
      if (!next.signal.aborted) setBusy('')
    }
  }

  useEffect(() => {
    if (!token) return
    request('GET')
    return () => controller.current?.abort()
  }, [token])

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
