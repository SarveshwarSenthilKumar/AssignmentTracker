import { useRef, useState } from 'react'
import { ArrowDown, ArrowUp, GripVertical, Pin, Plus, Search, X } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { readApiJson } from '../lib/apiResponse'
import { featureVisible } from '../lib/featureVisibility'
import { defaultNavigationPins, navigationPageIcons, navigationPages } from './AppNavigation'
import './NavigationSettings.css'

const labels = Object.fromEntries(navigationPages)

export default function NavigationSettings({ activeWorkspaceProfile } = {}) {
  const { user, token, updatePreferences } = useAuth()
  const saved = Array.isArray(user?.navigationPins) ? user.navigationPins : defaultNavigationPins
  const [draft, setDraft] = useState(null)
  const [query, setQuery] = useState('')
  const dragged = useRef(null)
  const saving = useRef(false)
  const [dropTarget, setDropTarget] = useState(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const pins = draft ?? saved
  const available = id => featureVisible(user?.hiddenFeatures, id)
  const choices = navigationPages.filter(([id, label]) => available(id) && !pins.includes(id) &&
    label.toLowerCase().includes(query.trim().toLowerCase()))
  const visiblePins = pins.filter(id => available(id) && labels[id])
  const dirty = pins.length !== saved.length || pins.some((id, index) => id !== saved[index])

  function edit(next) {
    setDraft(next)
    setStatus('')
    setError('')
  }

  function move(index, target) {
    if (index === target || index < 0 || target < 0 || target >= pins.length) return
    const next = [...pins]
    const [page] = next.splice(index, 1)
    next.splice(target, 0, page)
    edit(next)
  }

  async function save(value) {
    if (saving.current) return
    saving.current = true
    setBusy(true); setError(''); setStatus('')
    try {
      const response = await fetch('/api/account/preferences', {
        method: 'PUT',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ navigationPins: value }),
      })
      const data = await readApiJson(response)
      if (!response.ok) throw new Error(data.message || 'Could not save navigation settings.')
      if (data.navigationPins !== null && !Array.isArray(data.navigationPins)) throw new Error('Restart the updated backend and try again.')
      updatePreferences({ navigationPins: data.navigationPins })
      setDraft(null)
      setStatus('Navigation saved.')
    } catch (failure) { setError(failure.message) }
    finally { saving.current = false; setBusy(false) }
  }

  return <section className="confirmation-settings navigation-settings nav-pin-editor" aria-label="Navigation bar" aria-busy={busy}>
    <h3>Navigation bar</h3>
    <p>Pin pages for one-click access. On smaller screens, pinned pages appear first in the navigation menu.</p>
    {activeWorkspaceProfile && <p className="nav-profile-note">Your active profile, <strong>{activeWorkspaceProfile}</strong>, supplies its own pins. This editor changes your account pins. <a href="#/workspace">Edit profile pins in Workspace</a></p>}
    <div className="nav-preview" aria-label="Account navigation preview">
      <span><Pin size={15} aria-hidden="true"/> Top bar preview</span>
      <div>{visiblePins.length ? visiblePins.map(id => {
        const Icon = navigationPageIcons[id]
        return <span key={id}><Icon size={16} aria-hidden="true"/>{labels[id]}</span>
      }) : <span>No visible pinned pages</span>}</div>
    </div>
    <div className="nav-pin-columns">
      <div>
        <h4>Pinned pages <small>{pins.length}</small></h4>
        {pins.length ? <ol aria-label="Pinned pages">
          {pins.map((id, index) => {
            const label = labels[id] || id
            const Icon = navigationPageIcons[id]
            return <li key={id} className={dropTarget === id ? 'is-drop-target' : ''}
              onDragOver={event => {
                if (!dragged.current || busy) return
                event.preventDefault()
                event.dataTransfer.dropEffect = 'move'
                setDropTarget(id)
              }}
              onDrop={event => {
                if (!dragged.current || busy) return
                event.preventDefault()
                move(pins.indexOf(dragged.current), index)
                dragged.current = null
                setDropTarget(null)
              }}>
              <span className="nav-pin-grip" draggable={!busy} aria-hidden="true" title="Drag to reorder"
                onDragStart={event => {
                  dragged.current = id
                  event.dataTransfer.effectAllowed = 'move'
                  event.dataTransfer.setData('text/plain', id)
                }}
                onDragEnd={() => { dragged.current = null; setDropTarget(null) }}><GripVertical size={16}/></span>
              <div className="nav-pin-name">{Icon && <Icon size={16} aria-hidden="true"/>}<span>{label}
                {!available(id) && <small>Hidden in Platform visibility</small>}</span></div>
              <div className="navigation-settings-actions">
                <button type="button" disabled={busy || index === 0} aria-label={'Move ' + label + ' up'} title="Move up" onClick={() => move(index, index - 1)}><ArrowUp size={16}/></button>
                <button type="button" disabled={busy || index === pins.length - 1} aria-label={'Move ' + label + ' down'} title="Move down" onClick={() => move(index, index + 1)}><ArrowDown size={16}/></button>
                <button type="button" disabled={busy} aria-label={'Unpin ' + label} title="Unpin" onClick={() => edit(pins.filter(route => route !== id))}><X size={16}/></button>
              </div>
            </li>
          })}
        </ol> : <p>Choose a page to add your first pin.</p>}
      </div>
      <div>
        <h4>Add pages</h4>
        <label className="nav-pin-search"><Search size={16} aria-hidden="true"/>
          <input type="search" aria-label="Find a page to pin" placeholder="Find a page…" value={query} onChange={event => setQuery(event.target.value)}/>
        </label>
        <div className="nav-pin-choices">
          {choices.map(([id, label]) => {
            const Icon = navigationPageIcons[id]
            return <button key={id} type="button" disabled={busy} onClick={() => edit([...pins, id])} aria-label={'Pin ' + label}>
              <Icon size={16} aria-hidden="true"/>{label}<Plus size={15} aria-hidden="true"/>
            </button>
          })}
        </div>
        {!choices.length && <p>{query.trim() ? 'No available pages match your search.' : 'All available pages are pinned.'}</p>}
      </div>
    </div>
    <div className="navigation-settings-actions nav-pin-footer">
      <button type="button" className="nav-save" disabled={busy || !dirty} onClick={() => save(pins)}>{busy ? 'Saving…' : 'Save navigation'}</button>
      {dirty && <button type="button" disabled={busy} onClick={() => edit(null)}>Discard changes</button>}
      <button type="button" disabled={busy || (!dirty && user?.navigationPins == null)} onClick={() => save(null)}>Restore defaults</button>
      {dirty && <span>Unsaved changes</span>}
    </div>
    {status && <p role="status">{status}</p>}
    {error && <p role="alert">{error}</p>}
  </section>
}
