import { useRef, useState } from 'react'
import { dropPlace, furnitureRect, isOn } from './geometry.js'
import { clearOfStair } from './stairs.js'
import Furniture2D from './Furniture2D.jsx'

// Лестница на чертеже: ступени и стрелка вверх
function StairDrawing({ stair: st, flip }) {
  const along = st.along === 'x'
  const length = along ? st.w : st.d
  const steps = Array.from({ length: 13 }, (_, i) => (i * length) / 12)
  const lines = steps.map((s) => (along
    ? `M${st.x + s} ${flip(st.y)}V${flip(st.y + st.d)}`
    : `M${st.x} ${flip(st.y + s)}H${st.x + st.w}`)).join('')
  const cx = st.x + st.w / 2
  const cy = flip(st.y + st.d / 2)
  const arrow = along
    ? `M${st.x + 0.2} ${cy}H${st.x + st.w - 0.2}m-0.25 -0.18l0.25 0.18l-0.25 0.18`
    : `M${cx} ${flip(st.y + 0.2)}V${flip(st.y + st.d - 0.2)}m-0.18 0.25l0.18 -0.25l0.18 0.25`
  return (
    <g pointerEvents="none" fill="none">
      <rect x={st.x} y={flip(st.y + st.d)} width={st.w} height={st.d} fill="#123a6b" stroke="#e8f1ff" strokeWidth="0.04" />
      <path d={lines} stroke="#e8f1ff" strokeWidth="0.025" />
      <path d={arrow} stroke="#ffd27a" strokeWidth="0.07" />
    </g>
  )
}

export default function Plan2D({ plan, stair, roomId, itemId, onRoom, onItem, onMove }) {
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
    setDrag({ space, item, startX: p.x, startY: p.y, dx: 0, dy: 0 })
  }

  function moving(e) {
    if (!drag) return
    const p = point(e)
    setDrag({ ...drag, dx: p.x - drag.startX, dy: p.y - drag.startY })
  }

  function stopDrag() {
    if (drag && Math.hypot(drag.dx, drag.dy) > 0.05) {
      onMove(drag.item, dropPlace(plan, drag.space, drag.item, drag.dx, drag.dy), plan.id)
    }
    setDrag(null)
  }

  return (
    <svg ref={svg} role="img" aria-label="План 2D" viewBox={`${-pad} ${-pad} ${plan.width + pad * 2} ${plan.depth + pad * 2}`} onPointerMove={moving} onPointerUp={stopDrag}>
      <rect x={-pad} y={-pad} width={plan.width + pad * 2} height={plan.depth + pad * 2} fill="#123a6b" />
      {plan.spaces.map((s) => (
        <rect key={s.id} className="room" x={s.x} y={flip(s.y + s.depth)} width={s.width} height={s.depth}
          fill={s.id === roomId ? '#1d5394' : '#123a6b'} stroke={s.id === roomId ? '#ffd27a' : '#e8f1ff'} strokeWidth={s.id === roomId ? 0.18 : 0.13} onClick={() => onRoom?.(s.id)} />
      ))}

      {plan.spaces.flatMap((s) => clearOfStair(stair, s).map((item) => {
        const moved = drag?.item.id === item.id ? { ...item, x: item.x + drag.dx, y: item.y + drag.dy } : item
        const r = furnitureRect(s, moved)
        return (
          <g key={item.id}>
            <g className="furniture" transform={`translate(${s.x + moved.x} ${flip(s.y + moved.y)}) rotate(${item.rotation})`} onPointerDown={(e) => startDrag(e, s, item)}>
              <title>{item.name}</title>
              <Furniture2D item={item} />
            </g>
            {item.id === itemId && <rect x={r.x} y={flip(r.y + r.d)} width={r.w} height={r.d} fill="none" stroke="#ffd27a" strokeWidth="0.08" pointerEvents="none" />}
          </g>
        )
      }))}

      {stair && <StairDrawing stair={stair} flip={flip} />}

      {plan.openings.map((o, i) => {
        const w = o.horizontal ? o.length : 0.16
        const h = o.horizontal ? 0.16 : o.length
        const x = o.x - w / 2
        const y = flip(o.y) - h / 2
        if (o.kind === 'Window') return (
          <g key={i} pointerEvents="none">
            <rect x={x} y={y} width={w} height={h} fill="#123a6b" stroke="#6cc4ff" strokeWidth="0.035" />
            <path d={o.horizontal ? `M${x} ${flip(o.y)} h${w}` : `M${o.x} ${y} v${h}`} stroke="#6cc4ff" strokeWidth="0.035" />
          </g>
        )
        const color = o.kind === 'Entrance' ? '#ff9d5c' : '#ffd27a'
        const path = o.kind === 'Arch' ? null : doorPath(o)
        return (
          <g key={i} pointerEvents="none">
            <rect x={x} y={y} width={w} height={h} fill="#123a6b" />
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
