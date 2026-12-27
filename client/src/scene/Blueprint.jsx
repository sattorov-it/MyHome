import { useRef, useState } from 'react'
import { fixed } from '../text.js'
import { itemRect } from './plan.js'

export default function Blueprint({ plan, roomId, itemId, onRoom, onItem, onMove }) {
  const svg = useRef(null)
  const [drag, setDrag] = useState(null)
  const pad = 0.9
  const flip = (y) => plan.depth - y // вход внизу

  // Точка мыши в метрах
  function point(e) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current.getScreenCTM().inverse())
    return { x: p.x, y: flip(p.y) }
  }

  function down(e, space, item) {
    onItem?.(item.id)
    onRoom?.(space.id)
    if (!onMove) return
    svg.current.setPointerCapture(e.pointerId)
    const p = point(e)
    setDrag({ item, x: p.x, y: p.y, dx: 0, dy: 0 })
  }

  function move(e) {
    if (!drag) return
    const p = point(e)
    setDrag({ ...drag, dx: p.x - drag.x, dy: p.y - drag.y })
  }

  function up() {
    if (drag && Math.hypot(drag.dx, drag.dy) > 0.05) onMove(drag.item, fixed(drag.item.x + drag.dx), fixed(drag.item.y + drag.dy))
    setDrag(null)
  }

  return (
    <svg ref={svg} role="img" aria-label="План дома" viewBox={`${-pad} ${-pad} ${plan.width + pad * 2} ${plan.depth + pad * 2}`} onPointerMove={move} onPointerUp={up}>
      {plan.spaces.map((s) => <rect key={s.id} className={s.id === roomId ? 'room on' : 'room'} x={s.x} y={flip(s.y + s.depth)} width={s.width} height={s.depth} onClick={() => onRoom?.(s.id)} />)}

      {plan.spaces.flatMap((s) => s.products.map((item) => {
        const shown = drag?.item.id === item.id ? { ...item, x: item.x + drag.dx, y: item.y + drag.dy } : item
        const r = itemRect(s, shown)
        return (
          <rect key={item.id} className={item.id === itemId ? 'item on' : 'item'} x={r.x} y={flip(r.y + r.d)} width={r.w} height={r.d} rx="0.08"
            fill={item.color} onPointerDown={(e) => down(e, s, item)}><title>{item.name}</title></rect>
        )
      }))}

      {plan.openings.map((o, i) => {
        const w = o.horizontal ? o.length : 0.14
        const h = o.horizontal ? 0.14 : o.length
        return <rect key={i} className={'opening ' + o.kind} x={o.x - w / 2} y={flip(o.y) - h / 2} width={w} height={h} />
      })}

      {plan.spaces.map((s) => {
        const size = Math.min(0.34, s.width / 7, s.depth / 3)
        const x = s.x + s.width / 2
        return (
          <text key={s.id} x={x} y={flip(s.y + s.depth / 2)} fontSize={size}>
            <tspan x={x}>{s.name}</tspan>
            <tspan x={x} dy={size * 1.2} className="area">{s.area.toFixed(1)} м²</tspan>
          </text>
        )
      })}

      {/* размеры дома */}
      <path className="size" d={`M0 -0.45 H${plan.width} M0 -0.6 V-0.3 M${plan.width} -0.6 V-0.3 M-0.45 0 V${plan.depth} M-0.6 0 H-0.3 M-0.6 ${plan.depth} H-0.3`} />
      <text className="area" x={plan.width / 2} y="-0.55" fontSize="0.32">{plan.width.toFixed(2)} м</text>
      <text className="area" transform={`translate(-0.55 ${plan.depth / 2}) rotate(-90)`} fontSize="0.32">{plan.depth.toFixed(2)} м</text>
    </svg>
  )
}
