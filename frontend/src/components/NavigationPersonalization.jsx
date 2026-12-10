import { navigationAutoHideShortcut } from '../lib/shortcuts'
import { useNavigationAutoHidePreference } from '../lib/navigationAutoHide'
import { useState } from 'react'
import NavigationSettings from './NavigationSettings'
import NavigationMenuSettings from './NavigationMenuSettings'
import SectionNewTabSettings from './SectionNewTabSettings'

export default function NavigationPersonalization({ activeWorkspaceProfile, profilePins, hiddenFeatures }) {
  const [autoHide, setAutoHide] = useNavigationAutoHidePreference()
  const [error, setError] = useState('')
  const [view, setView] = useState('pins')
  return <section className="navigation-personalization" aria-labelledby="navigation-personalization-title">
    <h2 id="navigation-personalization-title">Main navigation</h2>
    <label className="nav-auto-hide-setting">
      <span><strong>Auto-hide on scroll</strong><small>Hide on scroll down and show on scroll up. Saved in this browser. Shortcut <kbd>{navigationAutoHideShortcut.keys}</kbd>.</small></span>
      <input type="checkbox" role="switch" aria-label="Auto-hide navigation on scroll" aria-keyshortcuts="Alt+Shift+N" checked={autoHide} onChange={event => {
        try { setAutoHide(event.target.checked); setError('') }
        catch { setError('This browser could not save your scrolling preference.') }
      }}/>
    </label>
    {error && <p role="alert">{error}</p>}
    <div className="nav-personalization-switch" role="group" aria-label="Customize main navigation">
      {[['pins', 'Pinned pages'], ['menus', 'Tools & Career'], ['tabs', 'Browser tabs']].map(([id, label]) =>
        <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}>{label}</button>
      )}
    </div>
    <div hidden={view !== 'pins'}><NavigationSettings activeWorkspaceProfile={activeWorkspaceProfile} hiddenFeatures={hiddenFeatures}/></div>
    <div hidden={view !== 'menus'}><NavigationMenuSettings hiddenFeatures={hiddenFeatures} profilePins={profilePins}/></div>
    <div hidden={view !== 'tabs'}><SectionNewTabSettings/></div>
  </section>
}
