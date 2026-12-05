import FaviconPageSettings from './FaviconPageSettings'
import { useRef, useState, useSyncExternalStore } from 'react'
import { Globe, ImagePlus, Monitor, Moon, Palette, SlidersHorizontal, Sun } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { readApiJson } from '../lib/apiResponse'
import { appearanceOptions, defaultAppearance, fontLabels, normalizeAppearance, prepareWallpaper, wallpapers, wallpaperStyle } from '../lib/appearance'
import { readFaviconMode, saveFaviconMode, subscribeToFaviconPreferences } from '../lib/pageFavicon'
import AppearancePreview from './AppearancePreview'

const fields = [
  ['textSize', 'Interface text size', 'Adjusts interface text without changing document content.'],
  ['density', 'Spacing', 'Change the padding around navigation, lists, and dashboard cards.'],
  ['corners', 'Corner shape', 'Change the shape of panels and controls that use the platform theme.'],
  ['contrast', 'Contrast', 'Make text and borders easier to distinguish.'],
  ['motion', 'Motion', 'Follow your device or reduce interface animations.'],
  ['loadingAnimations', 'Loading animations', 'Turn off spinner motion while keeping loading messages visible.'],
]
const colors = [['Slate blue', '#526c83'], ['Blue', '#2563eb'], ['Teal', '#0f766e'], ['Violet', '#7c3aed'], ['Rose', '#be185d'], ['Amber', '#b45309']]
const optionLabel = value => value === 'system' ? 'Match device' : value.replaceAll('-', ' ').replace(/^./, letter => letter.toUpperCase())
const sameAppearance = (a, b) => Object.keys(defaultAppearance).every(key => a[key] === b[key])
const modes = [['dark', 'Dark', Moon], ['light', 'Light', Sun], ['system', 'Match device', Monitor]]

export default function InterfaceAppearanceSettings() {
  const { user, token, updatePreferences } = useAuth()
  const saved = normalizeAppearance(user?.appearance)
  const savedMode = modes.some(([key]) => key === user?.themeMode) ? user.themeMode : 'dark'
  const [draft, setDraft] = useState(null)
  const [draftMode, setDraftMode] = useState(null)
  const [compare, setCompare] = useState(false)
  const faviconMode = useSyncExternalStore(subscribeToFaviconPreferences, readFaviconMode)
  const [busy, setBusy] = useState(false)
  const [readingImage, setReadingImage] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const lock = useRef(false)
  const value = normalizeAppearance(draft ?? saved)
  const mode = draftMode ?? savedMode
  const changed = mode !== savedMode || !sameAppearance(saved, value)
  const wallpaperImage = wallpaperStyle({ wallpaper: 'custom', wallpaperImage: (draft ?? saved).wallpaperImage })

  const change = (key, next) => {
    setDraft(previous => ({ ...(previous ?? saved), [key]: next }))
    clearFeedback()
  }

  async function uploadWallpaper(event) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    setReadingImage(true)
    clearFeedback()
    try {
      const wallpaperImage = await prepareWallpaper(file)
      setDraft(previous => ({ ...(previous ?? saved), wallpaper: 'custom', wallpaperImage }))
    } catch (failure) { setError(failure.message || 'Could not open the image.') }
    finally { setReadingImage(false) }
  }

  async function save() {
    if (lock.current) return
    lock.current = true
    setBusy(true); setNotice(''); setError('')
    try {
      const response = await fetch('/api/account/preferences', {
        method: 'PUT',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ appearance: value, themeMode: mode }),
      })
      const data = await readApiJson(response)
      if (!response.ok) throw new Error(data.message || 'Could not save appearance.')
      if (data.themeMode !== mode || data.appearance === undefined || !sameAppearance(normalizeAppearance(data.appearance), value)) {
        throw new Error('The server did not confirm all appearance settings. Your changes are still in the preview. Try saving again.')
      }
      updatePreferences({ appearance: data.appearance, themeMode: data.themeMode })
      setDraft(null)
      setDraftMode(null)
      setNotice('Appearance saved.')
    } catch (failure) { setError(failure.message) }
    finally { lock.current = false; setBusy(false) }
  }

  const controlsBusy = busy || readingImage

  function clearFeedback() {
    setNotice('')
    setError('')
    setCompare(false)
  }

  return <section className="interface-appearance-settings" aria-label="Interface appearance" aria-busy={controlsBusy}>
    <div className="appearance-customizer">
      <div className="appearance-options">
        <fieldset disabled={controlsBusy}>
          <legend><Palette size={17} aria-hidden="true"/> Theme and accent</legend>
          <div className="personalization-mode-grid" role="group" aria-label="Color mode">
            {modes.map(([key, label, Icon]) => <button key={key} type="button" aria-pressed={mode === key}
              onClick={() => { setDraftMode(key); clearFeedback() }}><Icon size={18} aria-hidden="true"/>{label}</button>)}
          </div>
          <div className="personalization-accent">
            <h4>Accent color</h4>
            <div className="appearance-swatches">
              <button type="button" aria-pressed={value.accent === 'default'} onClick={() => change('accent', 'default')}>Default</button>
              {colors.map(([name, color]) => <button key={color} type="button" className="appearance-swatch" aria-label={name}
                title={name} aria-pressed={value.accent === color} style={{ '--swatch': color }} onClick={() => change('accent', color)}/>)}
              <input type="color" aria-label="Custom accent color" title="Custom accent color" value={value.accent === 'default' ? '#526c83' : value.accent}
                onChange={event => change('accent', event.target.value)}/>
            </div>
          </div>
        </fieldset>
        <fieldset disabled={controlsBusy}>
          <legend><ImagePlus size={17} aria-hidden="true"/> Wallpaper</legend>
          <div className="personalization-wallpapers" role="group" aria-label="Wallpaper">
            {Object.entries(wallpapers).filter(([key]) => key !== 'custom' || (draft ?? saved).wallpaperImage)
              .map(([key, label]) => <button key={key} type="button" aria-pressed={value.wallpaper === key}
                onClick={() => change('wallpaper', key)}>
                <span className="personalization-wallpaper-sample" data-app-wallpaper={key} aria-hidden="true"
                  style={key === 'custom' ? { '--app-wallpaper-image': wallpaperImage } : undefined}/>
                {label}
              </button>)}
          </div>
          <label className="personalization-upload">
            <span>{readingImage ? 'Preparing image…' : 'Upload wallpaper'}<small>JPEG, PNG, or WebP · up to 15 MB</small></span>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadWallpaper}/>
          </label>
        </fieldset>
        <fieldset disabled={controlsBusy}>
          <legend><SlidersHorizontal size={17} aria-hidden="true"/> Typography and layout</legend>
          <div className="personalization-fields">
            <label><span>Interface font</span>
              <select value={value.fontFamily} onChange={event => change('fontFamily', event.target.value)}>
                {Object.entries(fontLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>
            {fields.map(([key, label, description]) => <label key={key} title={description}><span>{label}</span>
              <select value={value[key]} onChange={event => change(key, event.target.value)}>
                {appearanceOptions[key].map(option => <option key={option} value={option}>{optionLabel(option)}</option>)}
              </select>
            </label>)}
          </div>
        </fieldset>
        <div className="personalization-browser">
          <label><span><Globe size={16} aria-hidden="true"/> Browser tab icon<small>Saved in this browser</small></span>
            <select value={faviconMode} onChange={event => saveFaviconMode(event.target.value)}>
              <option value="page">Match the page</option><option value="default">Assignment Tracker icon</option><option value="hidden">Off</option>
            </select>
          </label>
          <FaviconPageSettings />
        </div>
      </div>
      <div className="personalization-preview-column">
        <AppearancePreview draft={value} saved={saved} changed={changed} mode={mode} savedMode={savedMode} compare={compare} setCompare={setCompare}/>
        <div className="appearance-settings-actions">
          <p role="status">{notice || (changed ? 'Unsaved appearance changes' : 'Appearance is up to date')}</p>
          {error && <p role="alert">{error}</p>}
          <div>
            <button className="personalization-primary" type="button" disabled={controlsBusy || !changed} onClick={save}>{busy ? 'Saving…' : 'Save appearance'}</button>
            {changed && <button type="button" disabled={controlsBusy} onClick={() => { setDraft(null); setDraftMode(null); clearFeedback() }}>Discard changes</button>}
            <button type="button" disabled={controlsBusy || (mode === 'dark' && sameAppearance(value, defaultAppearance))}
              onClick={() => { setDraft(defaultAppearance); setDraftMode('dark'); clearFeedback() }}>Use defaults</button>
          </div>
        </div>
      </div>
    </div>
  </section>
}
