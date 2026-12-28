import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import Furniture3D from './Furniture3D.jsx'
import Label from './Label.jsx'
import { WALL_HEIGHT, isOn, openingsOf, roomColors } from './geometry.js'

const T = 0.08 // толщина стены
const holes = { Window: [0.9, 2.3], Door: [0, 2.1], Entrance: [0, 2.2] }

// Одна стена с проёмами для дверей и окон
function wallParts(space, side, openings) {
  const horizontal = side === 'front' || side === 'back'
  const line = { front: space.y, back: space.y + space.depth, left: space.x, right: space.x + space.width }[side]
  const from = horizontal ? space.x : space.y
  const to = from + (horizontal ? space.width : space.depth)

  const cuts = openings
    .filter((o) => o.horizontal === horizontal && Math.abs((horizontal ? o.y : o.x) - line) < 0.03)
    .map((o) => {
      const center = horizontal ? o.x : o.y
      return { a: Math.max(from, center - o.length / 2), b: Math.min(to, center + o.length / 2), kind: o.kind }
    })
    .filter((c) => c.b - c.a > 0.05)
    .sort((x, y) => x.a - y.a)

  const parts = []
  let start = from
  for (const cut of cuts) {
    if (cut.a > start) parts.push({ a: start, b: cut.a, low: 0, high: WALL_HEIGHT })
    const [low, high] = holes[cut.kind]
    if (low > 0) parts.push({ a: cut.a, b: cut.b, low: 0, high: low })
    parts.push({ a: cut.a, b: cut.b, low: high, high: WALL_HEIGHT })
    start = cut.b
  }
  if (to > start) parts.push({ a: start, b: to, low: 0, high: WALL_HEIGHT })

  // Стена чуть сдвинута внутрь, чтобы у каждой комнаты был свой цвет
  const inside = side === 'front' || side === 'left' ? line + T / 2 : line - T / 2
  return parts.map((p) => ({ ...p, horizontal, inside }))
}

export default function Plan3D({ plan, floors = [plan], roomId, itemId, onRoom, onItem, fullWalls }) {
  const height = fullWalls ? WALL_HEIGHT : 1.1
  const X = (x) => x - plan.width / 2
  const Z = (y) => plan.depth / 2 - y
  const size = Math.max(plan.width, plan.depth)
  const far = floors.length > 1 ? 1.45 : 1 // высокий дом смотрим издалека

  return (
    <Canvas shadows camera={{ position: [0, size * 1.05 * far, size * 0.95 * far], fov: 42 }}>
      <ambientLight intensity={1.3} />
      <directionalLight position={[size * 0.6, size, size * 0.4]} intensity={1.6} castShadow shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-size} shadow-camera-right={size} shadow-camera-top={size} shadow-camera-bottom={-size} shadow-bias={-0.0005} />

      <mesh position={[0, -0.12, 0]} receiveShadow>
        <boxGeometry args={[plan.width + 3, 0.1, plan.depth + 3]} />
        <meshStandardMaterial color="#b9cfa4" />
      </mesh>

      {floors.map((floor, level) => (
        <group key={level} position={[0, level * (WALL_HEIGHT + 0.1), 0]}>
          {floor.spaces.map((s) => (
            <group key={s.id}>
              <mesh position={[X(s.x + s.width / 2), -0.04, Z(s.y + s.depth / 2)]} receiveShadow onClick={(e) => { e.stopPropagation(); onRoom?.(s.id) }}>
                <boxGeometry args={[s.width, 0.08, s.depth]} />
                <meshStandardMaterial color={s.id === roomId ? '#f0b67f' : s.floorColor || roomColors[s.kind]} />
              </mesh>

              {['front', 'back', 'left', 'right'].flatMap((side) => wallParts(s, side, openingsOf(floor, level)).map((p, i) => {
                const high = Math.min(p.high, height)
                if (high <= p.low) return null
                const middle = (p.a + p.b) / 2
                const length = p.b - p.a
                const at = (y) => p.horizontal ? [X(middle), y, Z(p.inside)] : [X(p.inside), y, Z(middle)]
                return (
                  <group key={side + i}>
                    <mesh castShadow receiveShadow position={at((p.low + high) / 2)}>
                      <boxGeometry args={p.horizontal ? [length, high - p.low, T] : [T, high - p.low, length]} />
                      <meshStandardMaterial color={s.wallColor} />
                    </mesh>
                    {/* тёмный верх стены, чтобы стены было лучше видно */}
                    <mesh position={at(high + 0.015)}>
                      <boxGeometry args={p.horizontal ? [length, 0.03, T + 0.01] : [T + 0.01, 0.03, length]} />
                      <meshStandardMaterial color="#4a5550" />
                    </mesh>
                  </group>
                )
              }))}

              {s.kind !== 'Corridor' && openingsOf(floor, level).filter((o) => isOn(o, s)).map((o, i) => {
                // стекло в окне и открытая дверь
                const glass = o.kind === 'Window'
                const low = glass ? holes.Window[0] : 0
                const high = Math.min(holes[o.kind][1], height)
                if (high <= low) return null
                const turn = o.horizontal ? 0 : Math.PI / 2
                if (glass) return (
                  <mesh key={i} position={[X(o.x), (low + high) / 2, Z(o.y)]} rotation={[0, turn, 0]}>
                    <boxGeometry args={[o.length, high - low, 0.04]} />
                    <meshStandardMaterial color="#7cc4ea" transparent opacity={0.6} />
                  </mesh>
                )
                const inward = o.horizontal ? Math.sign(s.y + s.depth / 2 - o.y) : Math.sign(s.x + s.width / 2 - o.x)
                const x = o.horizontal ? o.x - o.length / 2 : o.x + inward * o.length / 2
                const y = o.horizontal ? o.y + inward * o.length / 2 : o.y - o.length / 2
                return (
                  <mesh key={i} castShadow position={[X(x), high / 2, Z(y)]} rotation={[0, turn + Math.PI / 2, 0]}>
                    <boxGeometry args={[o.length, high, 0.05]} />
                    <meshStandardMaterial color={o.kind === 'Entrance' ? '#8a3b22' : '#9b7650'} />
                  </mesh>
                )
              })}

              {s.products.map((item) => (
                <group key={item.id} position={[X(s.x + item.x), 0, Z(s.y + item.y)]} rotation={[0, -item.rotation * Math.PI / 180, 0]}
                  onClick={(e) => { e.stopPropagation(); onItem?.(item.id); onRoom?.(s.id) }}>
                  <Furniture3D item={item} />
                  {item.id === itemId && <mesh position={[0, item.height + 0.25, 0]}><sphereGeometry args={[0.12]} /><meshBasicMaterial color="#c4793a" /></mesh>}
                </group>
              ))}

              {s.kind !== 'Corridor' && level === floors.length - 1 && <Label text={s.name} position={[X(s.x + s.width / 2), height + 0.35, Z(s.y + s.depth / 2)]} />}
            </group>
          ))}
        </group>
      ))}

      <OrbitControls makeDefault target={[0, (floors.length - 1) * WALL_HEIGHT / 2, 0]} maxPolarAngle={Math.PI / 2.1} minDistance={3} maxDistance={size * 3} />
    </Canvas>
  )
}
