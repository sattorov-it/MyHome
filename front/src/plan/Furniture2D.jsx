// Мебель на 2D плане (вид сверху). Центр в точке 0,0. Спинка мебели внизу (+y)
function R({ x, y, w, h, fill, rx = 0.05 }) {
  return <rect x={x} y={y} width={w} height={h} rx={rx} fill={fill} stroke="#4a4037" strokeWidth="0.025" />
}

function C({ x, y, r, fill }) {
  return <circle cx={x} cy={y} r={r} fill={fill} stroke="#4a4037" strokeWidth="0.025" />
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

  // спортивные вещи
  if (kind === 'Treadmill') return <>
    {base}
    <R x={-w * 0.3} y={-d * 0.45} w={w * 0.6} h={d * 0.72} fill="#222" />
    <R x={-w * 0.45} y={d * 0.32} w={w * 0.9} h={d * 0.12} fill="#22d3ee" />
  </>

  if (kind === 'ExerciseBike') return <>
    {base}
    <C x={0} y={d * 0.2} r={w * 0.3} fill="#777" />
    <C x={0} y={-d * 0.25} r={w * 0.18} fill="#222" />
    <path d={`M${-w * 0.45} ${d * 0.38} L${w * 0.45} ${d * 0.38}`} stroke="#4a4037" strokeWidth="0.05" />
  </>

  if (kind === 'BenchPress') return <>
    <R x={-w * 0.14} y={-d / 2} w={w * 0.28} h={d} fill={color} />
    <path d={`M${-w / 2} ${d * 0.3} L${w / 2} ${d * 0.3}`} stroke="#4a4037" strokeWidth="0.05" />
    {[-1, 1].map((x) => <R key={x} x={x * w * 0.43 - 0.06} y={d * 0.3 - 0.22} w={0.12} h={0.44} fill="#222" />)}
  </>

  if (kind === 'DumbbellRack') return <>
    {base}
    {[-0.3, -0.1, 0.1, 0.3].map((x) => <C key={x} x={x * w} y={0} r={d * 0.18} fill="#222" />)}
  </>

  if (kind === 'PunchingBag') return <>
    <C x={0} y={0} r={w * 0.45} fill="#555" />
    <C x={0} y={0} r={w * 0.22} fill={color} />
  </>

  if (kind === 'YogaMat') return <>
    {base}
    <C x={0} y={d * 0.4} r={w * 0.18} fill={color} />
  </>

  if (kind === 'PullUpBar') return <>
    <path d={`M${-w / 2} 0 L${w / 2} 0`} stroke="#4a4037" strokeWidth="0.06" />
    {[-1, 1].map((x) => <R key={x} x={x * w * 0.45 - 0.06} y={-d / 2} w={0.12} h={d} fill={color} />)}
  </>

  if (kind === 'TennisTable') return <>
    {base}
    <path d={`M${-w / 2} 0 L${w / 2} 0 M0 ${-d / 2} L0 ${d / 2}`} stroke="#4a4037" strokeWidth="0.03" />
  </>

  if (kind === 'Sofa') return <>
    {base}
    <R x={-w / 2 + 0.18} y={-d / 2 + 0.05} w={w / 2 - 0.2} h={d * 0.65} fill="#ffffff55" rx={0.1} />
    <R x={0.02} y={-d / 2 + 0.05} w={w / 2 - 0.2} h={d * 0.65} fill="#ffffff55" rx={0.1} />
  </>

  if (kind === 'DiningTable') return <>
    {[-1, 1].flatMap((x) => [-1, 1].map((y) => (
      <R key={`${x}${y}`} x={x * w * 0.25 - 0.18} y={y * (d / 2 - 0.2) - 0.18} w={0.36} h={0.36} fill="#8b6b4a" rx={0.1} />
    )))}
    <R x={-w / 2} y={-d * 0.3} w={w} h={d * 0.6} fill={color} rx={0.08} />
  </>

  if (kind === 'Desk') return <>
    <C x={0} y={-d / 2 + 0.1} r={0.2} fill="#5b6770" />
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
    <ellipse cx="0" cy={-d * 0.12} rx={w * 0.45} ry={d * 0.34} fill={color} stroke="#4a4037" strokeWidth="0.025" />
  </>

  if (kind === 'Shower') return <>
    {base}
    <C x={0} y={0} r={0.07} fill="#4a4037" />
    <path d={`M${-w / 2} ${-d / 2} L${w / 2} ${d / 2}`} stroke="#4a4037" strokeWidth="0.02" />
  </>

  if (kind === 'Washer') return <>
    {base}
    <C x={0} y={0} r={w * 0.3} fill="#cfe3ee" />
  </>

  if (kind === 'Wardrobe') return <>
    {base}
    <path d={`M0 ${-d / 2} L0 ${d / 2}`} stroke="#4a4037" strokeWidth="0.025" />
  </>

  return base
}
