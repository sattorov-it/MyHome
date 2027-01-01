import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'

// Дверь на петле. Открывается плавно
export default function Door({ opening: o, inward, open, height, X, Z, onClick }) {
  const leaf = useRef()
  const base = o.horizontal ? 0 : Math.PI / 2
  const turn = (o.horizontal ? inward : -inward) * 1.6
  const hinge = o.horizontal ? [X(o.x - o.length / 2), 0, Z(o.y)] : [X(o.x), 0, Z(o.y - o.length / 2)]

  useFrame((_, delta) => {
    const goal = base + (open ? turn : 0)
    leaf.current.rotation.y += (goal - leaf.current.rotation.y) * Math.min(1, delta * 7)
  })

  const w = o.length - 0.06
  return (
    <group position={hinge}>
      <group ref={leaf} rotation={[0, base + (open ? turn : 0), 0]} onClick={onClick}>
        <mesh position={[w / 2 + 0.03, height / 2, 0]} castShadow>
          <boxGeometry args={[w, height - 0.02, 0.05]} />
          <meshStandardMaterial color="#8d5f3a" roughness={0.5} />
        </mesh>
        {height > 1.8 && [0.55, 1.5].map((y) => (
          <mesh key={y} position={[w / 2 + 0.03, y, 0]}>
            <boxGeometry args={[w - 0.28, 0.66, 0.065]} />
            <meshStandardMaterial color="#a57247" roughness={0.55} />
          </mesh>
        ))}
        {[-0.06, 0.06].map((z) => (
          <mesh key={z} position={[w - 0.09, Math.min(1.05, height - 0.1), z]}>
            <sphereGeometry args={[0.035, 16, 12]} />
            <meshStandardMaterial color="#d4af55" metalness={0.9} roughness={0.25} />
          </mesh>
        ))}
      </group>
    </group>
  )
}
