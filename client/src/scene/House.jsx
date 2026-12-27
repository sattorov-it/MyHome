import Furniture from './Furniture.jsx'
import { wallBoxes } from './plan.js'

// Полы, стены и мебель — общие для 3D модели и прогулки
export default function House({ plan, height, roomId, itemId, onRoom, onItem }) {
  const X = (x) => x - plan.width / 2
  const Z = (y) => plan.depth / 2 - y

  return plan.spaces.map((s) => (
    <group key={s.id}>
      <mesh position={[X(s.x + s.width / 2), -0.04, Z(s.y + s.depth / 2)]} receiveShadow onClick={(e) => { e.stopPropagation(); onRoom?.(s.id) }}>
        <boxGeometry args={[s.width, 0.08, s.depth]} />
        <meshStandardMaterial color={s.id === roomId ? '#ffb547' : s.floorColor || '#b9a48a'} />
      </mesh>
      {wallBoxes(plan, s).map((b, i) => {
        const high = Math.min(b.high, height)
        return high > b.low && (
          <mesh key={i} position={[b.x, (b.low + high) / 2, b.z]} castShadow receiveShadow>
            <boxGeometry args={[b.w, high - b.low, b.d]} />
            <meshStandardMaterial color={s.wallColor} />
          </mesh>
        )
      })}
      {s.products.map((item) => (
        <group key={item.id} position={[X(s.x + item.x), 0, Z(s.y + item.y)]} rotation={[0, -item.rotation * Math.PI / 180, 0]}
          onClick={(e) => { e.stopPropagation(); onItem?.(item.id); onRoom?.(s.id) }}>
          <Furniture item={item} />
          {item.id === itemId && <mesh position={[0, item.height + 0.3, 0]}><sphereGeometry args={[0.13]} /><meshBasicMaterial color="#ffb547" /></mesh>}
        </group>
      ))}
    </group>
  ))
}
