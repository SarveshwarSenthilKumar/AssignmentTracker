import { useState, useSyncExternalStore } from 'react'
import { disabledFaviconPageEntries, enableFaviconPage, faviconSettingsPages, isPageFaviconDisabled,
  readDisabledFaviconPages, setPageFaviconDisabled, subscribeToFaviconPreferences } from '../lib/pageFavicon'

const custom = 'custom'

function appPage(value) {
  const input = value.trim()
  if (/^#\/[a-z\d-]+(?:[/?].*)?$/i.test(input)) return input
  try {
    const url = new URL(input)
    if (url.origin === window.location.origin && /^#\/[a-z\d-]+(?:[/?].*)?$/i.test(url.hash)) return url.hash
  } catch { /* Let the form display its validation message. */ }
  return null
}

export default function FaviconPageSettings() {
  const [selected, setSelected] = useState(faviconSettingsPages[0].path)
  const [link, setLink] = useState('')
  const [error, setError] = useState('')
  const snapshot = useSyncExternalStore(subscribeToFaviconPreferences, readDisabledFaviconPages)
  const disabled = disabledFaviconPageEntries(snapshot)
  const page = selected === custom ? appPage(link) : selected
  const turnedOff = page && isPageFaviconDisabled(page)

  const submit = event => {
    event.preventDefault()
    if (!page) { setError('Enter a page link from this app, such as #/documents.'); return }
    setPageFaviconDisabled(page, !turnedOff)
    setError('')
    if (selected === custom) setLink('')
  }

  return <section className="favicon-page-settings" aria-label="Per-page tab icon settings">
    <h3>Tab icon by page</h3>
    <p>Turning color off for a page uses the Assignment Tracker icon and hides the floating color button.</p>
    <form onSubmit={submit}>
      <label>Page<select value={selected} onChange={event=>{setSelected(event.target.value);setError('')}}>
        {faviconSettingsPages.map(option=><option key={option.path} value={option.path}>{option.label}</option>)}
        <option value={custom}>Enter a page link</option>
      </select></label>
      {selected===custom&&<label>Page link<input value={link} placeholder="#/documents/…" maxLength={2048}
        onChange={event=>{setLink(event.target.value);setError('')}} required/></label>}
      <button type="submit">{turnedOff ? 'Turn color on' : 'Turn color off'}</button>
    </form>
    {error&&<p role="alert">{error}</p>}
    {disabled.length>0&&<>
      <h4>Pages with color turned off</h4>
      <ul>{disabled.map(([id,label])=><li key={id}><span>{label}</span>
        <button type="button" onClick={()=>enableFaviconPage(id)} aria-label={`Turn color on for ${label}`}>Turn on</button>
      </li>)}</ul>
    </>}
  </section>
}
