// Мебел аз қуттиҳои оддӣ сохта мешавад. Пушти мебел ба тарафи +z аст
function Box({ size, at, color }) {
  return (
    <mesh position={at} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} />
    </mesh>
  )
}

function Legs({ w, d, h, color }) {
  return [-1, 1].flatMap((x) => [-1, 1].map((z) => (
    <Box key={`${x}${z}`} size={[0.07, h, 0.07]} at={[x * (w / 2 - 0.07), h / 2, z * (d / 2 - 0.07)]} color={color} />
  )))
}

export default function Furniture3D({ item }) {
  const { kind, width: w, depth: d, height: h, color } = item

  if (kind === 'Sofa') return <>
    <Box size={[w, h * 0.45, d]} at={[0, h * 0.23, 0]} color={color} />
    <Box size={[w, h, d * 0.25]} at={[0, h / 2, d * 0.375]} color={color} />
    <Box size={[0.18, h * 0.7, d]} at={[-w / 2 + 0.09, h * 0.35, 0]} color={color} />
    <Box size={[0.18, h * 0.7, d]} at={[w / 2 - 0.09, h * 0.35, 0]} color={color} />
  </>

  if (kind === 'Bed' || kind === 'KidsBed') return <>
    <Box size={[w, h * 0.35, d]} at={[0, h * 0.18, 0]} color={color} />
    <Box size={[w * 0.94, h * 0.22, d * 0.94]} at={[0, h * 0.45, -d * 0.02]} color="#f7f4ee" />
    <Box size={[w, h, 0.1]} at={[0, h / 2, d / 2 - 0.05]} color={color} />
    <Box size={[w * 0.7, 0.12, d * 0.18]} at={[0, h * 0.62, d * 0.3]} color="#ffffff" />
  </>

  if (kind === 'DiningTable' || kind === 'CoffeeTable' || kind === 'Desk') return <>
    <Box size={[w, 0.06, d]} at={[0, h - 0.03, 0]} color={color} />
    <Legs w={w} d={d} h={h - 0.06} color={color} />
  </>

  if (kind === 'Tv') return <>
    <Box size={[w, 0.4, d]} at={[0, 0.2, 0]} color="#8d6f4d" />
    <Box size={[w * 0.9, h * 0.6, 0.06]} at={[0, 0.4 + h * 0.3, d * 0.2]} color="#161719" />
  </>

  if (kind === 'Rug' || kind === 'Dastarkhan') return <Box size={[w, 0.02, d]} at={[0, 0.02, 0]} color={color} />

  if (kind === 'Toilet') return <>
    <Box size={[w, h * 0.5, d * 0.65]} at={[0, h * 0.25, -d * 0.17]} color={color} />
    <Box size={[w, h, d * 0.3]} at={[0, h / 2, d * 0.35]} color={color} />
  </>

  if (kind === 'Shower') return <>
    <Box size={[w, 0.1, d]} at={[0, 0.05, 0]} color="#f4f6f7" />
    <mesh position={[0, h / 2, 0]}>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial color={color} transparent opacity={0.25} />
    </mesh>
  </>

  return <>
    <Box size={[w, h, d]} at={[0, h / 2, 0]} color={color} />
    <Box size={[w * 0.04, h * 0.3, 0.03]} at={[w * 0.08, h * 0.6, -d / 2 - 0.02]} color="#44403a" />
  </>
}
