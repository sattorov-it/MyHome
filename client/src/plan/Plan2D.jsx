import { useRef, useState } from 'react'
import { furnitureRect, roomColors } from './geometry.js'

export default function Plan2D({ plan, roomId, itemId, onRoom, onItem, onMove }) {
  const svg = useRef(null)
  const [drag, setDrag] = useState(null)
  const pad = 0.4
  const flip = (y) => plan.depth - y // даромадгоҳ дар поён мешавад

  // Нуқтаи муш ба метр
  function point(e) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current.getScreenCTM().inverse())
    return { x: p.x, y: flip(p.y) }
  }

  function startDrag(e, space, item) {
    e.stopPropagation()
    onItem?.(item.id)
    onRoom?.(space.id)
    if (!onMove) return
    svg.current.setPointerCapture(e.pointerId)
    const p = point(e)
    setDrag({ item, startX: p.x, startY: p.y, dx: 0, dy: 0 })
  }

  function moving(e) {
    if (!drag) return
    const p = point(e)
    setDrag({ ...drag, dx: p.x - drag.startX, dy: p.y - drag.startY })
  }

  function stopDrag() {
    if (drag && Math.hypot(drag.dx, drag.dy) > 0.05) {
      onMove(drag.item, Math.round((drag.item.x + drag.dx) * 100) / 100, Math.round((drag.item.y + drag.dy) * 100) / 100)
    }
    setDrag(null)
  }

  return (
    <svg ref={svg} role="img" aria-label="Плани 2D" viewBox={`${-pad} ${-pad} ${plan.width + pad * 2} ${plan.depth + pad * 2}`} onPointerMove={moving} onPointerUp={stopDrag}>
      {plan.spaces.map((s) => (
        <rect key={s.id} className="room" x={s.x} y={flip(s.y + s.depth)} width={s.width} height={s.depth}
          fill={roomColors[s.kind]} stroke={s.id === roomId ? '#c4793a' : '#33433d'} strokeWidth={s.id === roomId ? 0.14 : 0.09} onClick={() => onRoom?.(s.id)} />
      ))}

      {plan.spaces.flatMap((s) => s.products.map((item) => {
        const moved = drag?.item.id === item.id ? { ...item, x: item.x + drag.dx, y: item.y + drag.dy } : item
        const r = furnitureRect(s, moved)
        return (
          <rect key={item.id} className="furniture" x={r.x} y={flip(r.y + r.d)} width={r.w} height={r.d} rx="0.06" fill={item.color}
            stroke={item.id === itemId ? '#c4793a' : '#4c4943'} strokeWidth={item.id === itemId ? 0.08 : 0.025} onPointerDown={(e) => startDrag(e, s, item)}>
            <title>{item.name}</title>
          </rect>
        )
      }))}

      {plan.openings.map((o, i) => {
        const w = o.horizontal ? o.length : 0.14
        const h = o.horizontal ? 0.14 : o.length
        const color = { Window: '#4aa3d8', Door: '#fbfaf7', Entrance: '#c2562f' }[o.kind]
        return <rect key={i} x={o.x - w / 2} y={flip(o.y) - h / 2} width={w} height={h} fill={color} pointerEvents="none" />
      })}

      {plan.spaces.map((s) => {
        const size = Math.min(0.34, s.width / 7, s.depth / 3)
        return (
          <text key={s.id} className="label" x={s.x + s.width / 2} y={flip(s.y + s.depth / 2)} fontSize={size}>
            <tspan x={s.x + s.width / 2}>{s.name}</tspan>
            <tspan x={s.x + s.width / 2} dy={size * 1.15} fontWeight="400">{s.area.toFixed(1)} м²</tspan>
          </text>
        )
      })}
    </svg>
  )
}
