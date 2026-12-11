import AppNavigation from './AppNavigation'

export default function NavigationPreview({ user, hiddenFeatures, pins, menus }) {
  return <figure className="nav-preview">
    <figcaption>Top bar preview <span>Open a menu to see where pages will appear.</span></figcaption>
    <div className="nav-preview-bar">
      <AppNavigation preview page="account" user={{ ...user, navigationMenus: menus ?? user?.navigationMenus }}
        hiddenFeatures={hiddenFeatures} profilePins={pins}/>
    </div>
  </figure>
}
