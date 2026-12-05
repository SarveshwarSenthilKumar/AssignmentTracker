import { useState } from 'react'
import { Check, Copy } from 'lucide-react'

export default function CopyTextButton({ text, getText, label = 'Copy text', disabled = false, className }) {
  const [result, setResult] = useState(null)
  const [pending, setPending] = useState(false)
  const status = result?.text === text ? result?.status : undefined

  async function copy() {
    setPending(true)
    setResult(null)
    try {
      await navigator.clipboard.writeText(getText ? getText() : text)
      setResult({ text, status: 'copied' })
    } catch {
      setResult({ text, status: 'failed' })
    } finally {
      setPending(false)
    }
  }

  const Icon = status === 'copied' ? Check : Copy
  return <span className="inline-flex flex-wrap items-center gap-2">
    <button type="button" className={className} onClick={copy}
      disabled={disabled || pending || (!getText && !text?.trim())}>
      <Icon size={15} aria-hidden="true" />{label}
    </button>
    <span role="status" className="text-xs">
      {status === 'copied' ? 'Copied.' : status === 'failed' ? 'Clipboard access unavailable.' : ''}
    </span>
  </span>
}
