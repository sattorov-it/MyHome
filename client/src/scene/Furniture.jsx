// Мебель из простых коробок. Спинка мебели смотрит в сторону +z
function Part({ size, at, color }) {
  return (
    <mesh position={at} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} />
    </mesh>
  )
}

export default function Furniture({ item }) {
  const { kind, width: w, depth: d, height: h, color } = item

  if (kind === 'Sofa') return <>
    <Part size={[w, h * 0.45, d]} at={[0, h * 0.23, 0]} color={color} />
    <Part size={[w, h, d * 0.25]} at={[0, h / 2, d * 0.375]} color={color} />
    <Part size={[0.18, h * 0.7, d]} at={[-w / 2 + 0.09, h * 0.35, 0]} color={color} />
    <Part size={[0.18, h * 0.7, d]} at={[w / 2 - 0.09, h * 0.35, 0]} color={color} />
  </>

  if (kind === 'Bed' || kind === 'KidsBed') return <>
    <Part size={[w, h * 0.35, d]} at={[0, h * 0.18, 0]} color={color} />
    <Part size={[w * 0.94, h * 0.22, d * 0.94]} at={[0, h * 0.45, 0]} color="#f4f1ea" />
    <Part size={[w, h, 0.1]} at={[0, h / 2, d / 2 - 0.05]} color={color} />
  </>

  if (['DiningTable', 'CoffeeTable', 'Desk'].includes(kind)) return <>
    <Part size={[w, 0.06, d]} at={[0, h - 0.03, 0]} color={color} />
    {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([x, z]) => <Part key={`${x}${z}`} size={[0.07, h, 0.07]} at={[x * (w / 2 - 0.07), h / 2, z * (d / 2 - 0.07)]} color={color} />)}
  </>

  if (kind === 'Tv') return <>
    <Part size={[w, 0.4, d]} at={[0, 0.2, 0]} color="#8d6f4d" />
    <Part size={[w * 0.9, h * 0.6, 0.06]} at={[0, 0.4 + h * 0.3, d * 0.2]} color="#111216" />
  </>

  if (kind === 'Rug' || kind === 'Dastarkhan') return <Part size={[w, 0.02, d]} at={[0, 0.02, 0]} color={color} />

  return <Part size={[w, h, d]} at={[0, h / 2, 0]} color={color} />
}
