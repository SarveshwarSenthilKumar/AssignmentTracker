import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import './ListPagination.css'

export function useListPagination(items, { pageSize = 25, resetKey, initialPage = 1, targetIndex = -1 } = {}) {
  const [position, setPosition] = useState({ resetKey, page: initialPage })
  const total = items.length
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const selectedPage = targetIndex >= 0
    ? Math.floor(targetIndex / pageSize) + 1
    : position.resetKey === resetKey ? position.page : initialPage
  const page = Math.min(Math.max(selectedPage, 1), pageCount)
  const start = (page - 1) * pageSize
  const end = Math.min(start + pageSize, total)

  useEffect(() => {
    if (position.resetKey !== resetKey || position.page !== page) {
      setPosition({ resetKey, page })
    }
  }, [position, resetKey, page])

  return {
    items: items.slice(start, end),
    start,
    end,
    total,
    page,
    pageCount,
    setPage: next => setPosition({ resetKey, page: Math.min(Math.max(next, 1), pageCount) }),
  }
}

export function PaginationControls({ pagination, label, disabled = false, as: Container = 'div' }) {
  const { start, end, total, page, pageCount, setPage } = pagination
  if (pageCount <= 1) return null

  return (
    <Container className="list-pagination">
      <nav aria-label={`${label} pagination`}>
        <button type="button" disabled={disabled || page === 1} onClick={() => setPage(page - 1)} aria-label={`Previous page of ${label}`}>
          <ChevronLeft size={16} aria-hidden="true" /> Previous
        </button>
        <span role="status" aria-atomic="true">{start + 1}–{end} of {total}</span>
        <button type="button" disabled={disabled || page === pageCount} onClick={() => setPage(page + 1)} aria-label={`Next page of ${label}`}>
          Next <ChevronRight size={16} aria-hidden="true" />
        </button>
      </nav>
    </Container>
  )
}

export default function PaginatedList({ items, label, as, pageSize, resetKey, initialPage, children }) {
  const pagination = useListPagination(items, { pageSize, resetKey, initialPage })

  return (
    <>
      <PaginationControls pagination={pagination} label={label} as={as} />
      {pagination.items.map((item, index) => children(item, pagination.start + index))}
    </>
  )
}
