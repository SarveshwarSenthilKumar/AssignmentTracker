import { useState } from 'react'
import NavigationSettings from './NavigationSettings'
import NavigationMenuSettings from './NavigationMenuSettings'
import SectionNewTabSettings from './SectionNewTabSettings'

export default function NavigationPersonalization({ activeWorkspaceProfile }) {
  const [view, setView] = useState('pins')
  return <section className="navigation-personalization" aria-labelledby="navigation-personalization-title">
    <h2 id="navigation-personalization-title">Main navigation</h2>
    <div className="nav-personalization-switch" role="group" aria-label="Customize main navigation">
      {[['pins', 'Pinned pages'], ['menus', 'Dropdown menus'], ['tabs', 'Browser tabs']].map(([id, label]) =>
        <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}>{label}</button>
      )}
    </div>
    <div hidden={view !== 'pins'}><NavigationSettings activeWorkspaceProfile={activeWorkspaceProfile}/></div>
    <div hidden={view !== 'menus'}><NavigationMenuSettings/></div>
    <div hidden={view !== 'tabs'}><SectionNewTabSettings/></div>
  </section>
}
