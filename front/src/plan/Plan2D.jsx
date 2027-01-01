import { useRef, useState } from 'react'
import { dropPlace, furnitureRect, isOn, snapOpening } from './geometry.js'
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
      <rect x={st.x} y={flip(st.y + st.d)} width={st.w} height={st.d} fill="#c49a6c" stroke="#3b3f45" strokeWidth="0.05" />
      <path d={lines} stroke="#6e4f2f" strokeWidth="0.03" />
      <path d={arrow} stroke="#ffffff" strokeWidth="0.07" />
    </g>
  )
}

// Рисунки пола: доски, крупная плитка для ванной и кухни
function Floors() {
  return (
    <defs>
      <pattern id="wood" width="1.6" height="0.4" patternUnits="userSpaceOnUse">
        <path d="M0 0H1.6M0 0.2H1.6M0.5 0V0.2M1.3 0.2V0.4" stroke="#00000030" strokeWidth="0.015" fill="none" />
      </pattern>
      <pattern id="tile" width="0.5" height="0.5" patternUnits="userSpaceOnUse">
        <path d="M0 0H0.5M0 0V0.5" stroke="#00000028" strokeWidth="0.02" fill="none" />
      </pattern>
    </defs>
  )
}

const tiled = ['Bathroom', 'Kitchen', 'Storage']
const floorColor = (s) => s.floorColor || (tiled.includes(s.kind) ? '#dfe3e1' : s.kind === 'Corridor' ? '#e8e0d0' : '#dcb98c')

export default function Plan2D({ plan, stair, roomId, itemId, onRoom, onItem, onMove, onMoveOpening }) {
  const svg = useRef(null)
  const [drag, setDrag] = useState(null)
  const [hole, setHole] = useState(null) // окно или дверь, которую тащат
  const pad = 0.4
  const flip = (y) => plan.depth - y // вход оказывается внизу

  // Точка мыши в метрах
  function point(e) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current.getScreenCTM().inverse())
    return { x: p.x, y: flip(p.y) }
  }

  // Подпись ставим туда, где под ней меньше всего мебели
  function labelPlace(s) {
    // на лестнице подпись не пишем
    const onStair = ({ x, y }) => (stair && x + 0.9 > stair.x && x - 0.9 < stair.x + stair.w && y + 0.5 > stair.y && y - 0.5 < stair.y + stair.d ? 10 : 0)
    const busy = ({ x, y }) => s.products.filter((item) => {
      const r = furnitureRect(s, item)
      return x + 0.6 > r.x && x - 0.6 < r.x + r.w && y + 0.3 > r.y && y - 0.3 < r.y + r.d
    }).length
    const places = (s.width > 6 ? [0.5, 0.25, 0.75, 0.15, 0.85] : [0.5, 0.25, 0.75]).flatMap((px) => [0.5, 0.7, 0.3, 0.82].map((py) => ({ x: s.x + s.width * px, y: s.y + s.depth * py })))
    // в узкой комнате подпись остаётся по центру по ширине
    const fit = s.width < 2.8 ? places.slice(0, 4) : places
    return fit.sort((a, b) => busy(a) + onStair(a) - busy(b) - onStair(b))[0]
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

  function startHole(e, o) {
    if (!onMoveOpening) return
    e.stopPropagation()
    svg.current.setPointerCapture(e.pointerId)
    setHole({ from: o, to: o })
  }

  function moving(e) {
    if (!drag && !hole) return
    const p = point(e)
    if (hole) setHole({ ...hole, to: snapOpening(plan, hole.from, p.x, p.y) })
    else setDrag({ ...drag, dx: p.x - drag.startX, dy: p.y - drag.startY })
  }

  function stopDrag() {
    if (hole && (hole.to.x !== hole.from.x || hole.to.y !== hole.from.y)) onMoveOpening(hole.from, hole.to, plan.id)
    if (drag && Math.hypot(drag.dx, drag.dy) > 0.05) {
      onMove(drag.item, dropPlace(plan, drag.space, drag.item, drag.dx, drag.dy), plan.id)
    }
    setDrag(null)
    setHole(null)
  }

  return (
    <svg ref={svg} role="img" aria-label="План 2D" viewBox={`${-pad} ${-pad} ${plan.width + pad * 2} ${plan.depth + pad * 2}`} onPointerMove={moving} onPointerUp={stopDrag}>
      <Floors />
      <rect x={-pad} y={-pad} width={plan.width + pad * 2} height={plan.depth + pad * 2} fill="#f3f1ec" />
      {plan.spaces.map((s) => (
        <g key={s.id} className="room" onClick={() => onRoom?.(s.id)}>
          <rect x={s.x} y={flip(s.y + s.depth)} width={s.width} height={s.depth} fill={floorColor(s)} />
          <rect x={s.x} y={flip(s.y + s.depth)} width={s.width} height={s.depth} fill={`url(#${tiled.includes(s.kind) ? 'tile' : 'wood'})`}
            stroke="#3b3f45" strokeWidth="0.14" />
          {s.id === roomId && <rect x={s.x + 0.1} y={flip(s.y + s.depth) + 0.1} width={s.width - 0.2} height={s.depth - 0.2} fill="#2f6bff18" stroke="#2f6bff" strokeWidth="0.08" />}
        </g>
      ))}

      {plan.spaces.flatMap((s) => clearOfStair(stair, s).map((item) => {
        let room = s
        let moved = item
        if (drag?.item.id === item.id) {
          const place = dropPlace(plan, drag.space, drag.item, drag.dx, drag.dy)
          room = plan.spaces.find((x) => x.id === place.spaceId)
          moved = { ...item, x: place.x, y: place.y }
        }
        const r = furnitureRect(room, moved)
        return (
          <g key={item.id}>
            <g className="furniture" transform={`translate(${room.x + moved.x} ${flip(room.y + moved.y)}) rotate(${item.rotation})`} onPointerDown={(e) => startDrag(e, s, item)}>
              <title>{item.name}</title>
              <Furniture2D item={item} />
            </g>
            {item.id === itemId && <rect x={r.x} y={flip(r.y + r.d)} width={r.w} height={r.d} fill="none" stroke="#2f6bff" strokeWidth="0.08" pointerEvents="none" />}
          </g>
        )
      }))}

      {stair && <StairDrawing stair={stair} flip={flip} />}

      {plan.openings.map((original, i) => {
        const o = hole && hole.from.id === original.id ? hole.to : original
        const w = o.horizontal ? o.length : 0.18
        const h = o.horizontal ? 0.18 : o.length
        const x = o.x - w / 2
        const y = flip(o.y) - h / 2
        // открытый проём (арка) не переносится
        const drags = onMoveOpening && original.kind !== 'Arch'
        const grab = drags && <rect x={x - 0.15} y={y - 0.15} width={w + 0.3} height={h + 0.3} fill="transparent" />
        const props = { className: drags ? 'opening' : undefined, onPointerDown: (e) => drags && startHole(e, original) }
        if (o.kind === 'Window') return (
          <g key={i} {...props}>
            <rect x={x} y={y} width={w} height={h} fill="#cfeaff" stroke="#3b3f45" strokeWidth="0.03" />
            <path d={o.horizontal ? `M${x} ${flip(o.y)} h${w}` : `M${o.x} ${y} v${h}`} stroke="#2a8fd6" strokeWidth="0.05" />
            {grab}
          </g>
        )
        const color = o.kind === 'Entrance' ? '#c2410c' : '#8a5a2b'
        const path = o.kind === 'Arch' ? null : doorPath(o)
        return (
          <g key={i} {...props}>
            <rect x={x} y={y} width={w} height={h} fill="#e8e0d0" />
            {path && <path d={path} fill="#8a5a2b14" stroke={color} strokeWidth="0.05" />}
            {grab}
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
