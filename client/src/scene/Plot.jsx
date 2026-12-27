const names = { Pool: 'Бассейн', Garage: 'Гараж', Terrace: 'Терраса' }
const colors = { Pool: '#3aa7d9', Garage: '#7d8591', Terrace: '#b98d5c' }

export default function Plot({ plan }) {
  const box = (key, x, y, w, d, color, text) => (
    <g key={key}>
      <rect x={x} y={plan.plotDepth - y - d} width={w} height={d} rx="0.2" fill={color} />
      <text x={x + w / 2} y={plan.plotDepth - y - d / 2 + 0.3} fontSize={Math.min(1, w / 5)}>{text}</text>
    </g>
  )

  return (
    <svg role="img" aria-label="Участок" viewBox={`-1 -1 ${plan.plotWidth + 2} ${plan.plotDepth + 2}`}>
      <rect width={plan.plotWidth} height={plan.plotDepth} rx="0.5" fill="#24402f" />
      {box('house', plan.houseX, plan.houseY, plan.width, plan.depth, '#c8a15e', 'Дом')}
      {plan.outdoor.map((o, i) => box(i, o.x, o.y, o.width, o.depth, colors[o.kind], names[o.kind]))}
    </svg>
  )
}
