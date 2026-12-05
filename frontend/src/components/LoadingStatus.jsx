import { Loader2 } from 'lucide-react'

export default function LoadingStatus({ label = 'Loading…', className = '' }) {
  return <div role="status" className={`app-loading-status ${className}`}>
    <Loader2 size={22} className="animate-spin" aria-hidden="true" />
    <span>{label}</span>
  </div>
}
