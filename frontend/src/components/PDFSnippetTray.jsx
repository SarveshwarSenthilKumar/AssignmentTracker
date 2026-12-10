import SnippetQuiz from './SnippetQuiz'
import { useEffect, useRef, useState } from 'react'
import { PDFDocument, StandardFonts } from 'pdf-lib'
import { downloadBlob } from '../lib/documentFormats'
import { studySourceHref } from '../lib/studySources'
import './PDFSnippetTray.css'

async function tray(account, update) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open('assignmenttracker-pdf-snippets', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('trays')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction('trays', update ? 'readwrite' : 'readonly')
      const store = transaction.objectStore('trays')
      const request = store.get(account)
      let items
      let error
      request.onsuccess = () => {
        try {
          items = request.result || []
          if (update) {
            items = update(items)
            store.put(items, account)
          }
        } catch (cause) {
          error = cause
          transaction.abort()
        }
      }
      transaction.oncomplete = () => resolve(items)
      transaction.onabort = () => reject(error || transaction.error || new Error('Could not save the snippet tray.'))
    })
  } finally {
    db.close()
  }
}

async function exportSheet(items) {
  const pdf = await PDFDocument.create()
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  let page
  let top = 0
  for (const [index, item] of items.entries()) {
    const image = await pdf.embedPng(item.dataUrl)
    const scale = Math.min(540 / image.width, 300 / image.height, 1)
    const height = image.height * scale
    if (top < height + 66) {
      page = pdf.addPage([612, 792])
      page.drawText('Snippet study sheet', { x: 36, y: 750, size: 18, font })
      top = 720
    }
    const label = item.name.replace(/[^\x20-\x7e]/g, '?').slice(0, 74)
    page.drawText((index + 1) + '. ' + label + ' | Page ' + item.page, { x: 36, y: top, size: 10, font })
    page.drawImage(image, { x: 36, y: top - 12 - height, width: image.width * scale, height })
    top -= height + 36
  }
  await downloadBlob(new Blob([await pdf.save()], { type: 'application/pdf' }), 'snippet-study-sheet.pdf')
}

export default function PDFSnippetTray({ account, capture, onClose }) {
  const dialog = useRef(null)
  const [quizId, setQuizId] = useState(null)
  const [items, setItems] = useState([])
  const [pending, setPending] = useState(true)
  const [savedCapture, setSavedCapture] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => { dialog.current.showModal() }, [])
  useEffect(() => {
    let active = true
    tray(account).then(result => { if (active) setItems(result) })
      .catch(cause => { if (active) setError(cause.message) })
      .finally(() => { if (active) setPending(false) })
    return () => { active = false }
  }, [account])

  async function perform(action) {
    setPending(true)
    setError('')
    try { await action() }
    catch (cause) { setError(cause.message || 'The snippet operation failed.') }
    finally { setPending(false) }
  }

  const change = update => perform(async () => setItems(await tray(account, update)))
  const move = (id, offset) => change(current => {
    const next = [...current]
    const index = next.findIndex(item => item.id === id)
    const destination = index + offset
    if (index < 0 || destination < 0 || destination >= next.length) return next
    const [item] = next.splice(index, 1)
    next.splice(destination, 0, item)
    return next
  })

  const quiz = items.find(item => item.id === quizId)
  return <dialog ref={dialog} className="pdf-snippet-tray" onClose={onClose}
    onKeyDown={event => event.stopPropagation()} aria-label="PDF snippet tray">
    <header><h2>PDF snippet tray</h2><button type="button" onClick={onClose}>Close</button></header>
    <p>Collect regions from your PDFs and arrange them in study-sheet order. This tray is saved in this browser.</p>
    {capture && <button type="button" disabled={pending || savedCapture} onClick={() => perform(async () => {
      const updated = await tray(account, current => {
        if (current.length >= 50 || current.reduce((size, item) => size + item.dataUrl.length, capture.dataUrl.length) > 32 * 1024 * 1024) {
          throw new Error('The tray is full. Remove a snippet or capture a smaller region.')
        }
        return [...current, { ...capture, id: crypto.randomUUID() }]
      })
      setItems(updated)
      setSavedCapture(true)
    })}>{savedCapture ? 'Snippet added' : 'Add captured region'}</button>}
    {error && <p role="alert">{error}</p>}
    {quiz ? <SnippetQuiz item={quiz} pending={pending} onClose={() => setQuizId(null)}
      onChange={update => change(current => current.map(item => item.id === quiz.id
        ? { ...item, covers: update(item.covers || []) } : item))}/> : <>
    {!items.length && !pending && <p>Copy a region in a PDF, then choose Add snippet to tray.</p>}
    <ol>{items.map((item, index) => <li key={item.id}>
      <img src={item.dataUrl} alt={'Snippet from ' + item.name + ', page ' + item.page}/>
      <a href={studySourceHref({ ...item, kind: 'pdf' })} target="_blank" rel="noopener noreferrer">{item.name} · Page {item.page}</a>
      <div className="pdf-snippet-actions">
        <button type="button" disabled={pending} onClick={() => setQuizId(item.id)}>Quiz from snippet</button>
        <button type="button" disabled={pending || index === 0} onClick={() => move(item.id, -1)} aria-label={'Move snippet ' + (index + 1) + ' up'}>Up</button>
        <button type="button" disabled={pending || index === items.length - 1} onClick={() => move(item.id, 1)} aria-label={'Move snippet ' + (index + 1) + ' down'}>Down</button>
        <button type="button" disabled={pending} onClick={() => change(current => current.filter(entry => entry.id !== item.id))} aria-label={'Remove snippet ' + (index + 1)}>Remove</button>
      </div>
    </li>)}</ol>
    <footer><span role="status">{pending ? 'Working…' : items.length + ' snippets'}</span>
      <button type="button" disabled={pending || !items.length} onClick={() => perform(() => exportSheet(items))}>Export study sheet PDF</button>
    </footer></>}
  </dialog>
}
