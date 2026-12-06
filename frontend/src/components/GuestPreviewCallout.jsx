import { ArrowRight } from 'lucide-react'
import './GuestPreviewCallout.css'

export default function GuestPreviewCallout({ className, accountHref, accountLabel }) {
  return <section className={`guest-preview-callout ${className}`} aria-labelledby="guest-preview-title">
    <div>
      <h2 id="guest-preview-title">Try the workspace without an account</h2>
      <p>Plan a task, mark up a PDF, or open the Detective Wall. This browser automatically deletes guest documents and workspace data after 24 hours.</p>
    </div>
    <div className="guest-preview-actions">
      <a className="landing-button" href="#/guest" data-landing-interaction="open_guest_workspace">
        Try the guest workspace <ArrowRight size={17} aria-hidden="true" />
      </a>
      {accountHref && <a className="landing-secondary" href={accountHref} data-landing-cta="footer">{accountLabel}</a>}
    </div>
  </section>
}
