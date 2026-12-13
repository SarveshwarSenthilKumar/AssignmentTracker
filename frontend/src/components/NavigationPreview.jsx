import AppNavigation from './AppNavigation'

export default function NavigationPreview({ user, hiddenFeatures, pins, menus, onReorder, reorderDisabled }) {
  return <figure className="nav-preview">
    <figcaption>Top bar preview <span>{onReorder ? 'Open Tools or Career and drag pages to reorder them, or use the arrow buttons.' : 'Open a menu to see where pages will appear.'}</span></figcaption>
    <div className="nav-preview-bar">
      <AppNavigation preview page="account" user={{ ...user, navigationMenus: menus ?? user?.navigationMenus }}
        hiddenFeatures={hiddenFeatures} profilePins={pins} onPreviewReorder={onReorder} reorderDisabled={reorderDisabled}/>
    </div>
  </figure>
}
