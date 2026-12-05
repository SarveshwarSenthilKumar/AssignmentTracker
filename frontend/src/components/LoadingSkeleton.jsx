const layouts = {
  list: ['68%', '47%', '59%'],
  compact: ['64%', '43%'],
  cards: ['72%', '55%', '65%'],
}

export default function LoadingSkeleton({ label, layout = 'list' }) {
  return <div className={`loading-skeleton loading-skeleton--${layout}`} role="status">
    <span className="sr-only">{label}</span>
    <div className="loading-skeleton-shapes" aria-hidden="true">
      {layout === 'page' ? <div className="loading-skeleton-page" /> :
        layouts[layout].map(width => <div className="loading-skeleton-row" key={width}>
          <span className="loading-skeleton-mark" />
          <span className="loading-skeleton-lines">
            <span style={{ width }} />
            <span />
          </span>
        </div>)}
    </div>
  </div>
}
