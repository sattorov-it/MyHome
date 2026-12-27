import { outdoor } from '../labels.js'

const colors = { Pool: '#7cc4e8', Garage: '#b9bcbf', Terrace: '#d9b98c' }

export default function PlotMap({ plan }) {
  const flip = (y) => plan.plotDepth - y
  const box = (key, x, y, w, d, color, text) => (
    <g key={key}>
      <rect x={x} y={flip(y + d)} width={w} height={d} fill={color} stroke="#56655e" strokeWidth="0.1" />
      <text className="label" x={x + w / 2} y={flip(y + d / 2) + 0.3} fontSize={Math.min(1, w / 5)}>{text}</text>
    </g>
  )

  return (
    <svg viewBox={`0 0 ${plan.plotWidth} ${plan.plotDepth}`} role="img" aria-label="Нақшаи замин" style={{ width: '100%', maxHeight: 260 }}>
      <rect width={plan.plotWidth} height={plan.plotDepth} fill="#cfe0bf" />
      {box('house', plan.houseX, plan.houseY, plan.width, plan.depth, '#eadbc0', 'Хона')}
      {plan.outdoor.map((o, i) => box(i, o.x, o.y, o.width, o.depth, colors[o.kind], outdoor[o.kind]))}
    </svg>
  )
}
