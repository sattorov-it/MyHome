// Мебель на 2D плане (вид сверху). Центр в точке 0,0. Спинка мебели внизу (+y)
function R({ x, y, w, h, fill, rx = 0.05 }) {
  return <rect x={x} y={y} width={w} height={h} rx={rx} fill={fill} fillOpacity="0.3" stroke="#e8f1ff" strokeWidth="0.025" />
}

function C({ x, y, r, fill }) {
  return <circle cx={x} cy={y} r={r} fill={fill} fillOpacity="0.3" stroke="#e8f1ff" strokeWidth="0.025" />
}

export default function Furniture2D({ item }) {
  const { kind, width: w, depth: d, color } = item
  const base = <R x={-w / 2} y={-d / 2} w={w} h={d} fill={color} rx={0.08} />

  if (kind === 'Bed' || kind === 'KidsBed') return <>
    {base}
    <R x={-w * 0.46} y={-d * 0.47} w={w * 0.92} h={d * 0.66} fill="#c9d8ea" />
    <R x={-w * 0.42} y={d * 0.23} w={w * 0.38} h={d * 0.18} fill="#fff" rx={0.1} />
    <R x={w * 0.04} y={d * 0.23} w={w * 0.38} h={d * 0.18} fill="#fff" rx={0.1} />
  </>

  if (kind === 'Sofa') return <>
    {base}
    <R x={-w / 2 + 0.18} y={-d / 2 + 0.05} w={w / 2 - 0.2} h={d * 0.65} fill="#ffffff55" rx={0.1} />
    <R x={0.02} y={-d / 2 + 0.05} w={w / 2 - 0.2} h={d * 0.65} fill="#ffffff55" rx={0.1} />
  </>

  if (kind === 'DiningTable') return <>
    {[-1, 1].flatMap((x) => [-1, 1].map((y) => (
      <R key={`${x}${y}`} x={x * w * 0.25 - 0.18} y={y * (d / 2 + 0.02) - 0.18} w={0.36} h={0.36} fill="#8b6b4a" rx={0.1} />
    )))}
    {base}
  </>

  if (kind === 'Desk') return <>
    <C x={0} y={-d / 2 - 0.1} r={0.22} fill="#5b6770" />
    {base}
  </>

  if (kind === 'Stove') return <>
    {base}
    {[-1, 1].flatMap((x) => [-1, 1].map((y) => <C key={`${x}${y}`} x={x * w * 0.22} y={y * d * 0.22} r={w * 0.13} fill="#777" />))}
  </>

  if (kind === 'Sink' || kind === 'Basin') return <>
    {base}
    <R x={-w * 0.3} y={-d * 0.3} w={w * 0.6} h={d * 0.55} fill="#e6f4f8" rx={0.15} />
  </>

  if (kind === 'Toilet') return <>
    <R x={-w / 2} y={d * 0.2} w={w} h={d * 0.3} fill={color} />
    <ellipse cx="0" cy={-d * 0.12} rx={w * 0.45} ry={d * 0.34} fill={color} fillOpacity="0.3" stroke="#e8f1ff" strokeWidth="0.025" />
  </>

  if (kind === 'Shower') return <>
    {base}
    <C x={0} y={0} r={0.07} fill="#e8f1ff" />
    <path d={`M${-w / 2} ${-d / 2} L${w / 2} ${d / 2}`} stroke="#e8f1ff" strokeWidth="0.02" />
  </>

  if (kind === 'Washer') return <>
    {base}
    <C x={0} y={0} r={w * 0.3} fill="#cfe3ee" />
  </>

  if (kind === 'Wardrobe') return <>
    {base}
    <path d={`M0 ${-d / 2} L0 ${d / 2}`} stroke="#e8f1ff" strokeWidth="0.025" />
  </>

  return base
}
