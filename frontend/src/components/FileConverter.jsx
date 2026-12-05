import CopyTextButton from './CopyTextButton'
import { useEffect, useId, useRef, useState } from 'react'
import { Download, FilePlus, X } from 'lucide-react'
import { converterAccept, converterFormats, converterMaxBytes, conversionTargets, convertFile } from '../lib/fileConverter'
import { downloadBlob } from '../lib/documentFormats'
import { createDocument } from '../lib/createDocument'
import { readApiJson } from '../lib/apiResponse'

export default function FileConverter({ source, token, folderId, onClose, onSaved, allowSave = true }) {
  const id = useId()
  const [file, setFile] = useState(source)
  const [target, setTarget] = useState(() => conversionTargets(source)[0] || '')
  const [page, setPage] = useState('1')
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const panel = useRef(null)
  const lock = useRef(false)
  const targets = conversionTargets(file)
  const inputName = file?.originalName || file?.name || ''
  const pdfImage = /\.pdf$/i.test(inputName) && target && target !== 'txt'

  useEffect(() => {
    const opener = document.activeElement
    panel.current?.scrollIntoView({ block: 'nearest' })
    panel.current?.focus({ preventScroll: true })
    return () => { if (opener?.isConnected) opener.focus({ preventScroll: true }) }
  }, [])

  const resetOutput = () => { setResult(null); setSaved(false); setError('') }
  const run = async (status, action) => {
    if (lock.current) return
    lock.current = true
    setBusy(status)
    setError('')
    try { await action() }
    catch (failure) { setError(failure.message || 'Could not convert the file.') }
    finally { lock.current = false; setBusy('') }
  }

  const convert = event => {
    event.preventDefault()
    if (!file || !targets.includes(target)) return
    run('Converting…', async () => {
      resetOutput()
      let input = file
      if (file._id) {
        const response = await fetch(`/api/pdfs/${file._id}/download`, { headers: { Authorization: `Bearer ${token}` } })
        if (!response.ok) throw new Error((await readApiJson(response)).message || 'Could not read the library file.')
        if (Number(response.headers.get('Content-Length')) > converterMaxBytes) throw new Error('Choose a file up to 10 MB.')
        const blob = await response.blob()
        input = new File([blob], inputName, { type: blob.type })
      }
      const blob = await convertFile(input, target, { pageNumber: Number(page) })
      const suffix = pdfImage ? ` - page ${page}` : ' - converted'
      const name = (inputName.replace(/\.[^.]+$/, '').slice(0, 100) || 'Document') + suffix + ' ' + target.toUpperCase()
      const text = ['txt', 'csv', 'tsv', 'json'].includes(target) ? await blob.text() : null
      setResult({ blob, name, extension: target, text })
    })
  }

  const save = () => run('Saving…', async () => {
    const created = await createDocument({ token, folderId, name: result.name,
      content: result.blob, mime: result.blob.type, extension: result.extension })
    setSaved(true)
    onSaved(created)
  })

  return <section ref={panel} tabIndex={-1} aria-labelledby={id} className="file-converter"
    onKeyDown={event => {
      event.stopPropagation()
      if (event.key === 'Escape' && !busy) { event.preventDefault(); onClose() }
    }}>
    <header><h3 id={id}>File Converter</h3>
      <button type="button" disabled={!!busy} onClick={onClose} aria-label="Close File Converter"><X size={17}/></button>
    </header>
    <p>Convert an image, PDF, or CSV, TSV, or JSON table. Input files can be up to 10 MB.</p>
    <form onSubmit={convert}>
      {file?._id ? <span>Library file <strong>{inputName}</strong></span> :
        <label>Source file<input type="file" accept={converterAccept} disabled={!!busy} onChange={event => {
          const chosen = event.target.files[0]
          if (!chosen) return
          resetOutput()
          setPage('1')
          setFile(chosen)
          const [defaultTarget = ''] = conversionTargets(chosen)
          setTarget(defaultTarget)
          if (!defaultTarget) setError('Choose a supported file type.')
        }} /></label>}
      {targets.length > 0 && <label>Convert to<select value={target} disabled={!!busy} onChange={event => {
        setTarget(event.target.value)
        resetOutput()
      }}>{targets.map(format => <option key={format} value={format}>{converterFormats[format].label}</option>)}</select></label>}
      {pdfImage && <label>PDF page<input type="number" min="1" step="1" value={page} required disabled={!!busy}
        onChange={event => { setPage(event.target.value); resetOutput() }} /></label>}
      <button className="library-primary" type="submit" disabled={!!busy || !target}>Convert file</button>
    </form>
    {/\.(?:gif|webp)$/i.test(inputName) && <p>Animated images are converted as a single frame.</p>}
    {target === 'txt' && <p>Extracts selectable PDF text from up to 100 pages. Scans require OCR.</p>}
    {(/\.json$/i.test(inputName) || target === 'json') && <p>JSON tables use an array of rows, with each row represented by an array of cells.</p>}
    {busy && <p role="status">{busy}</p>}
    {error && <p className="library-modal-error" role="alert">{error}</p>}
    {result && <div className="file-converter-result">
      <strong>{result.name}.{result.extension}</strong>
      {result.text !== null && <CopyTextButton text={result.text} label="Copy converted text" disabled={!!busy} />}
      <button type="button" disabled={!!busy} onClick={() => run('Preparing download…', () => downloadBlob(result.blob, `${result.name}.${result.extension}`))}><Download size={16}/>Download</button>
      {allowSave && <button type="button" disabled={!!busy || saved || result.blob.size > converterMaxBytes} onClick={save}><FilePlus size={16}/>{saved ? 'Saved to Documents' : 'Save to Documents'}</button>}
      {allowSave && result.blob.size > converterMaxBytes && <p>Files over 10 MB can be downloaded.</p>}
    </div>}
  </section>
}
