import { useRef, useState } from 'react'
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react'

export default function NavigationPreviewOrder({ items, renderLink, move, disabled }) {
  const dragged = useRef(null)
  const [target, setTarget] = useState(null)
  function clear() {
    dragged.current = null
    setTarget(null)
  }

  return items.map((item, index) => {
    const [id, label] = item
    return <div className={'an-preview-order-row' + (target === id ? ' is-drop-target' : '')}
      key={id} draggable={!disabled && items.length > 1}
      onDragStart={event => {
        dragged.current = id
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('text/plain', id)
      }}
      onDragOver={event => {
        if (disabled || !dragged.current || dragged.current === id) return
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
        setTarget(id)
      }}
      onDragLeave={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setTarget(previous => previous === id ? null : previous)
      }}
      onDrop={event => {
        if (disabled || !dragged.current) return
        event.preventDefault()
        move(dragged.current, id)
        clear()
      }}
      onDragEnd={clear}>
      <GripVertical size={14} aria-hidden="true"/>
      {renderLink(item)}
      <button type="button" disabled={disabled || index === 0} aria-label={'Move ' + label + ' up'}
        onClick={() => move(id, items[index - 1][0])}><ArrowUp size={14} aria-hidden="true"/></button>
      <button type="button" disabled={disabled || index === items.length - 1} aria-label={'Move ' + label + ' down'}
        onClick={() => move(id, items[index + 1][0])}><ArrowDown size={14} aria-hidden="true"/></button>
    </div>
  })
}
