import { useRef, useState } from 'react'
import { furnitureRect, isOn, roomColors } from './geometry.js'
import Furniture2D from './Furniture2D.jsx'

export default function Plan2D({ plan, roomId, itemId, onRoom, onItem, onMove }) {
  const svg = useRef(null)
  const [drag, setDrag] = useState(null)
  const pad = 0.4
  const flip = (y) => plan.depth - y // вход оказывается внизу

  // Точка мыши в метрах
  function point(e) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current.getScreenCTM().inverse())
    return { x: p.x, y: flip(p.y) }
  }

  // Подпись ставим туда, где под ней меньше всего мебели
  function labelPlace(s) {
    const busy = ({ x, y }) => s.products.filter((item) => {
      const r = furnitureRect(s, item)
      return x + 0.6 > r.x && x - 0.6 < r.x + r.w && y + 0.3 > r.y && y - 0.3 < r.y + r.d
    }).length
    const places = [0.5, 0.25, 0.75].flatMap((px) => [0.5, 0.7, 0.3, 0.82].map((py) => ({ x: s.x + s.width * px, y: s.y + s.depth * py })))
    // в узкой комнате подпись остаётся по центру по ширине
    const fit = s.width < 2.8 ? places.slice(0, 4) : places
    return fit.sort((a, b) => busy(a) - busy(b))[0]
  }

  // Дверь открывается внутрь комнаты, а не в коридор
  function doorPath(o) {
    const room = plan.spaces.find((s) => s.kind !== 'Corridor' && isOn(o, s))
    if (!room) return null
    const L = o.length
    if (o.horizontal) {
      const side = room.y + room.depth / 2 > o.y ? -1 : 1
      const x = o.x - L / 2, y = flip(o.y)
      return `M${x} ${y} L${x} ${y + side * L} A${L} ${L} 0 0 ${side < 0 ? 1 : 0} ${x + L} ${y}`
    }
    const side = room.x + room.width / 2 > o.x ? 1 : -1
    const x = o.x, y = flip(o.y) - L / 2
    return `M${x} ${y} L${x + side * L} ${y} A${L} ${L} 0 0 ${side > 0 ? 1 : 0} ${x} ${y + L}`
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
    <svg ref={svg} role="img" aria-label="План 2D" viewBox={`${-pad} ${-pad} ${plan.width + pad * 2} ${plan.depth + pad * 2}`} onPointerMove={moving} onPointerUp={stopDrag}>
      {plan.spaces.map((s) => (
        <rect key={s.id} className="room" x={s.x} y={flip(s.y + s.depth)} width={s.width} height={s.depth}
          fill={roomColors[s.kind]} stroke={s.id === roomId ? '#c4793a' : '#33433d'} strokeWidth={s.id === roomId ? 0.18 : 0.13} onClick={() => onRoom?.(s.id)} />
      ))}

      {plan.spaces.flatMap((s) => s.products.map((item) => {
        const moved = drag?.item.id === item.id ? { ...item, x: item.x + drag.dx, y: item.y + drag.dy } : item
        const r = furnitureRect(s, moved)
        return (
          <g key={item.id}>
            <g className="furniture" transform={`translate(${s.x + moved.x} ${flip(s.y + moved.y)}) rotate(${item.rotation})`} onPointerDown={(e) => startDrag(e, s, item)}>
              <title>{item.name}</title>
              <Furniture2D item={item} />
            </g>
            {item.id === itemId && <rect x={r.x} y={flip(r.y + r.d)} width={r.w} height={r.d} fill="none" stroke="#c4793a" strokeWidth="0.08" pointerEvents="none" />}
          </g>
        )
      }))}

      {plan.openings.map((o, i) => {
        const w = o.horizontal ? o.length : 0.16
        const h = o.horizontal ? 0.16 : o.length
        const x = o.x - w / 2
        const y = flip(o.y) - h / 2
        if (o.kind === 'Window') return (
          <g key={i} pointerEvents="none">
            <rect x={x} y={y} width={w} height={h} fill="#fff" stroke="#2f8fc4" strokeWidth="0.035" />
            <path d={o.horizontal ? `M${x} ${flip(o.y)} h${w}` : `M${o.x} ${y} v${h}`} stroke="#2f8fc4" strokeWidth="0.035" />
          </g>
        )
        const color = o.kind === 'Entrance' ? '#c2562f' : '#8a6a45'
        const path = doorPath(o)
        return (
          <g key={i} pointerEvents="none">
            <rect x={x} y={y} width={w} height={h} fill="#fbfaf7" />
            {path && <path d={path} fill="none" stroke={color} strokeWidth="0.04" />}
          </g>
        )
      })}

      {plan.spaces.map((s) => {
        const size = Math.min(0.34, s.width / 7, s.depth / 3)
        const place = labelPlace(s)
        return (
          <text key={s.id} className="label" x={place.x} y={flip(place.y)} fontSize={size}>
            <tspan x={place.x}>{s.name}</tspan>
            <tspan x={place.x} dy={size * 1.15} fontWeight="400">{s.area.toFixed(1)} м²</tspan>
          </text>
        )
      })}
    </svg>
  )
}
