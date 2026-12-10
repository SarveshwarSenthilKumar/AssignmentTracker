import AppNavigation from './AppNavigation'

export default function NavigationPreview({ user, hiddenFeatures, pins, menus }) {
  return <figure className="nav-preview">
    <figcaption>Top bar preview</figcaption>
    <div className="nav-preview-bar" inert="" aria-hidden="true">
      <AppNavigation preview page="account" user={{ ...user, navigationMenus: menus ?? user?.navigationMenus }}
        hiddenFeatures={hiddenFeatures} profilePins={pins}/>
    </div>
  </figure>
}
