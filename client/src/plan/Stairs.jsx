import { RISE } from './stairs.js'

// Лестница: ступени, подступенки и перила
export default function Stairs({ stair: st, X, Z }) {
  const along = st.along === 'x'
  const length = along ? st.w : st.d
  const width = along ? st.d : st.w
  const n = 16
  const step = length / n
  const middle = [X(st.x + st.w / 2), 0, Z(st.y + st.d / 2)]
  const slope = Math.atan2(RISE, length)

  // внутри группы лестница всегда идёт вдоль +x
  return (
    <group position={middle} rotation={[0, along ? 0 : Math.PI / 2, 0]}>
      {Array.from({ length: n }, (_, i) => {
        const x = -length / 2 + (i + 0.5) * step
        const y = (i + 1) * RISE / n
        return (
          <group key={i}>
            <mesh position={[x, y - 0.035, 0]} castShadow receiveShadow>
              <boxGeometry args={[step + 0.05, 0.07, width]} />
              <meshStandardMaterial color="#2b2e31" roughness={0.4} />
            </mesh>
            <mesh position={[x + step / 2 - 0.015, y - RISE / n / 2, 0]} castShadow>
              <boxGeometry args={[0.03, RISE / n, width - 0.04]} />
              <meshStandardMaterial color="#e9e7e2" />
            </mesh>
            {i % 2 === 0 && [-1, 1].map((s) => (
              <mesh key={s} position={[x, y + 0.45, s * (width / 2 - 0.04)]}>
                <cylinderGeometry args={[0.016, 0.016, 0.9, 8]} />
                <meshStandardMaterial color="#2b2e31" />
              </mesh>
            ))}
          </group>
        )
      })}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, RISE / 2 + 0.98, s * (width / 2 - 0.04)]} rotation={[0, 0, slope]}>
          <boxGeometry args={[Math.hypot(length, RISE), 0.06, 0.06]} />
          <meshStandardMaterial color="#25282b" />
        </mesh>
      ))}
    </group>
  )
}
