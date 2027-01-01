import { RoundedBox } from '@react-three/drei'
import { texture } from './textures.js'

// Мебель из простых фигур. Спинка мебели смотрит в сторону +z
function Box({ size, at, color, rough = 0.7, metal = 0 }) {
  return (
    <mesh position={at} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={rough} metalness={metal} />
    </mesh>
  )
}

function Round({ r, h, at, color }) {
  return (
    <mesh position={at} castShadow>
      <cylinderGeometry args={[r, r, h, 24]} />
      <meshStandardMaterial color={color} roughness={0.5} />
    </mesh>
  )
}

function Leaves({ at, size }) {
  return (
    <mesh position={at} castShadow>
      <icosahedronGeometry args={[size, 1]} />
      <meshStandardMaterial color="#4f7f3a" flatShading />
    </mesh>
  )
}

// Мягкая деталь со скруглёнными углами: подушки, матрас, диван
function Soft({ size, at, color }) {
  return (
    <RoundedBox args={size} position={at} radius={Math.min(...size) * 0.35} smoothness={3} castShadow receiveShadow>
      <meshStandardMaterial color={color} roughness={1} />
    </RoundedBox>
  )
}

function Legs({ w, d, h, color }) {
  return [-1, 1].flatMap((x) => [-1, 1].map((z) => (
    <Box key={`${x}${z}`} size={[0.07, h, 0.07]} at={[x * (w / 2 - 0.07), h / 2, z * (d / 2 - 0.07)]} color={color} />
  )))
}

// Палка или диск, лежащие вдоль оси x
function Bar({ r, h, at, color }) {
  return (
    <mesh position={at} rotation={[0, 0, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[r, r, h, 20]} />
      <meshStandardMaterial color={color} metalness={0.4} roughness={0.4} />
    </mesh>
  )
}

// Металлическая ручка
function Handle({ at, size }) {
  return <Box size={size} at={at} color="#c9ced3" rough={0.25} metal={0.85} />
}

// Стул. side = 1 или -1: с какой стороны спинка
function Chair({ at, side }) {
  return (
    <group position={at}>
      <Soft size={[0.42, 0.07, 0.4]} at={[0, 0.46, 0]} color="#5b6b7f" />
      <Soft size={[0.42, 0.44, 0.06]} at={[0, 0.76, side * 0.17]} color="#5b6b7f" />
      <Legs w={0.4} d={0.38} h={0.43} color="#4a3626" />
    </group>
  )
}

// Дверцы шкафа с ручками на передней стороне
function Doors({ w, h, d, y, color, count }) {
  const each = w / count
  return Array.from({ length: count }, (_, i) => {
    const x = -w / 2 + each * (i + 0.5)
    return (
      <group key={i}>
        <Soft size={[each - 0.02, h, 0.025]} at={[x, y, -d / 2 - 0.008]} color={color} />
        <Handle size={[0.02, Math.min(0.3, h * 0.35), 0.03]} at={[x + (i % 2 ? -1 : 1) * (each / 2 - 0.07), y, -d / 2 - 0.035]} />
      </group>
    )
  })
}

export default function Furniture3D({ item }) {
  const { kind, width: w, depth: d, height: h, color } = item

  // спортивные вещи
  if (kind === 'Treadmill') return <>
    <Soft size={[w, 0.16, d]} at={[0, 0.1, 0]} color={color} />
    <Box size={[w * 0.66, 0.02, d * 0.82]} at={[0, 0.19, -d * 0.06]} color="#111316" />
    {[-1, 1].map((x) => <group key={x}>
      <Box size={[0.06, h * 0.85, 0.08]} at={[x * w * 0.43, h * 0.45, d * 0.4]} color="#9aa3ad" />
      <Box size={[0.05, 0.05, d * 0.35]} at={[x * w * 0.43, h * 0.74, d * 0.22]} color="#22262c" />
    </group>)}
    <Box size={[w * 0.95, 0.2, 0.1]} at={[0, h * 0.9, d * 0.4]} color={color} />
    <Box size={[w * 0.45, 0.12, 0.02]} at={[0, h * 0.91, d * 0.34]} color="#22d3ee" />
  </>

  if (kind === 'ExerciseBike') return <>
    {[-0.42, 0.42].map((z) => <Bar key={z} r={0.035} h={w} at={[0, 0.04, z * d]} color="#8b9298" />)}
    <Box size={[0.08, 0.08, d * 0.8]} at={[0, 0.12, 0]} color={color} />
    <Bar r={h * 0.22} h={0.1} at={[0, h * 0.28, d * 0.22]} color="#2b2f36" />
    <Box size={[0.07, h * 0.5, 0.07]} at={[0, h * 0.42, -d * 0.2]} color={color} />
    <Soft size={[0.22, 0.08, 0.3]} at={[0, h * 0.68, -d * 0.22]} color="#1d1f23" />
    <Box size={[0.07, h * 0.65, 0.07]} at={[0, h * 0.55, d * 0.3]} color={color} />
    <Bar r={0.025} h={w * 0.8} at={[0, h * 0.9, d * 0.3]} color="#1d1f23" />
    <Box size={[0.16, 0.11, 0.04]} at={[0, h * 0.98, d * 0.32]} color="#22d3ee" />
  </>

  if (kind === 'BenchPress') return <>
    <Soft size={[0.34, 0.1, d * 0.9]} at={[0, 0.46, -d * 0.04]} color={color} />
    {[-0.35, 0.35].map((z) => <Box key={z} size={[0.3, 0.42, 0.07]} at={[0, 0.21, z * d]} color="#22262c" />)}
    {[-1, 1].map((x) => <group key={x}>
      <Box size={[0.07, h * 0.85, 0.07]} at={[x * w * 0.26, h * 0.43, d * 0.3]} color="#9aa3ad" />
      <Bar r={0.2} h={0.06} at={[x * w * 0.4, h * 0.88, d * 0.3]} color="#16181b" />
      <Bar r={0.15} h={0.05} at={[x * w * 0.45, h * 0.88, d * 0.3]} color="#a5282c" />
    </group>)}
    <Bar r={0.02} h={w} at={[0, h * 0.88, d * 0.3]} color="#c6ccd1" />
  </>

  if (kind === 'DumbbellRack') return <>
    {[-1, 1].map((x) => <Box key={x} size={[0.07, h, d * 0.7]} at={[x * (w / 2 - 0.04), h / 2, 0]} color={color} />)}
    {[0.4, 0.85].map((y) => <group key={y}>
      <Box size={[w, 0.05, d * 0.7]} at={[0, h * y, 0]} color={color} />
      {[-0.3, -0.1, 0.1, 0.3].map((x, i) => <group key={x} position={[x * w, h * y + 0.11, 0]}>
        <Bar r={0.02} h={0.18} at={[0, 0, 0]} color="#c6ccd1" />
        {[-1, 1].map((s) => <Bar key={s} r={0.055 + i * 0.008} h={0.05} at={[s * 0.07, 0, 0]} color="#16181b" />)}
      </group>)}
    </group>)}
  </>

  if (kind === 'PunchingBag') return <>
    <Round r={w * 0.42} h={0.08} at={[0, 0.04, 0]} color="#22262c" />
    <Round r={0.04} h={h} at={[0, h / 2, d * 0.35]} color="#9aa3ad" />
    <Box size={[0.07, 0.07, d * 0.4]} at={[0, h - 0.03, d * 0.17]} color="#9aa3ad" />
    <Round r={0.012} h={h * 0.12} at={[0, h * 0.91, 0]} color="#22262c" />
    <Round r={w * 0.22} h={h * 0.52} at={[0, h * 0.59, 0]} color={color} />
  </>

  if (kind === 'YogaMat') return <>
    <Box size={[w, 0.02, d]} at={[0, 0.02, 0]} color={color} />
    <Bar r={0.07} h={w} at={[0, 0.08, d * 0.44]} color={color} />
  </>

  if (kind === 'PullUpBar') return <>
    {[-1, 1].map((x) => <group key={x}>
      <Box size={[0.08, h, 0.08]} at={[x * (w / 2 - 0.05), h / 2, 0]} color={color} />
      <Box size={[0.1, 0.06, d]} at={[x * (w / 2 - 0.05), 0.03, 0]} color={color} />
    </group>)}
    <Bar r={0.025} h={w} at={[0, h - 0.04, 0]} color="#c6ccd1" />
  </>

  if (kind === 'TennisTable') return <>
    <Box size={[w, 0.05, d]} at={[0, h - 0.025, 0]} color={color} />
    <Box size={[0.015, 0.004, d]} at={[0, h + 0.003, 0]} color="#ffffff" />
    {[-1, 1].map((z) => <Box key={z} size={[w, 0.004, 0.02]} at={[0, h + 0.003, z * (d / 2 - 0.02)]} color="#ffffff" />)}
    <Box size={[w * 1.06, 0.15, 0.015]} at={[0, h + 0.075, 0]} color="#e8ecf2" />
    <Legs w={w} d={d} h={h - 0.05} color="#2b2a28" />
  </>

  if (kind === 'Sofa') return <>
    <Soft size={[w, h * 0.4, d]} at={[0, h * 0.26, 0]} color={color} />
    <Soft size={[w, h * 0.85, d * 0.25]} at={[0, h * 0.58, d * 0.375]} color={color} />
    <Soft size={[0.2, h * 0.65, d]} at={[-w / 2 + 0.1, h * 0.38, 0]} color={color} />
    <Soft size={[0.2, h * 0.65, d]} at={[w / 2 - 0.1, h * 0.38, 0]} color={color} />
    {[-1, 1].map((x) => <group key={x}>
      <Soft size={[w / 2 - 0.22, 0.16, d * 0.68]} at={[x * (w / 4 - 0.06), h * 0.52, -d * 0.12]} color={color} />
      <Soft size={[w / 2 - 0.3, h * 0.42, 0.16]} at={[x * (w / 4 - 0.06), h * 0.78, d * 0.22]} color="#c8cdd2" />
    </group>)}
    <Legs w={w} d={d} h={h * 0.07} color="#2e2a26" />
    {/* декоративные подушки */}
    {[-1, 1].map((x) => <group key={x} position={[x * (w / 2 - 0.38), h * 0.72, d * 0.08]} rotation={[0.3, -x * 0.25, 0]}>
      <Soft size={[0.38, 0.36, 0.12]} at={[0, 0, 0]} color={x < 0 ? '#e07a4f' : '#e6d8c3'} />
    </group>)}
  </>

  if (kind === 'Bed' || kind === 'KidsBed') return <>
    <Box size={[w, h * 0.3, d]} at={[0, h * 0.17, 0]} color={color} />
    <Soft size={[w * 0.95, h * 0.26, d * 0.95]} at={[0, h * 0.45, -d * 0.02]} color="#f7f4ee" />
    <Soft size={[w, h, 0.14]} at={[0, h / 2, d / 2 - 0.07]} color={color} />
    <Soft size={[w * 0.99, 0.14, d * 0.62]} at={[0, h * 0.56, -d * 0.18]} color="#7d9cc4" />
    <Soft size={[w * 0.99, 0.15, d * 0.12]} at={[0, h * 0.57, d * 0.1]} color="#e9eef6" />
    <Soft size={[w * 0.38, 0.15, d * 0.18]} at={[-w * 0.22, h * 0.64, d * 0.3]} color="#ffffff" />
    <Soft size={[w * 0.38, 0.15, d * 0.18]} at={[w * 0.22, h * 0.64, d * 0.3]} color="#ffffff" />
    <Soft size={[w * 1.01, 0.16, d * 0.2]} at={[0, h * 0.57, -d * 0.36]} color="#e07a4f" />
  </>

  if (kind === 'DiningTable') return <>
    <Soft size={[w, 0.06, d * 0.72]} at={[0, h - 0.03, 0]} color={color} />
    <Legs w={w} d={d * 0.72} h={h - 0.06} color="#4a3626" />
    {/* стулья внутри размеров стола, чтобы не заезжать в стену */}
    {[-1, 1].flatMap((x) => [-1, 1].map((z) => <Chair key={`${x}${z}`} at={[x * w * 0.25, 0, z * (d / 2 - 0.2)]} side={z} />))}
    <Round r={0.07} h={0.2} at={[0, h + 0.1, 0]} color="#f4f2ee" />
    <Leaves at={[0, h + 0.3, 0]} size={0.12} />
    {[-1, 1].map((x) => <Round key={x} r={0.13} h={0.015} at={[x * w * 0.3, h + 0.01, 0]} color="#ffffff" />)}
  </>

  if (kind === 'Stove') return <>
    <Box size={[w, h, d]} at={[0, h / 2, 0]} color={color} />
    <Box size={[w, 0.025, d]} at={[0, h + 0.012, 0]} color="#17181a" />
    {[-1, 1].flatMap((x) => [-1, 1].map((z) => (
      <Round key={`${x}${z}`} r={w * 0.13} h={0.012} at={[x * w * 0.22, h + 0.03, z * d * 0.22]} color="#4a4d52" />
    )))}
    {/* духовка и ручки */}
    <Box size={[w * 0.82, h * 0.42, 0.02]} at={[0, h * 0.38, -d / 2 - 0.01]} color="#1d2125" />
    <Box size={[w * 0.7, 0.03, 0.04]} at={[0, h * 0.63, -d / 2 - 0.035]} color="#c6ccd1" />
    {[-0.3, -0.1, 0.1, 0.3].map((x) => <Box key={x} size={[0.04, 0.04, 0.04]} at={[x * w, h * 0.85, -d / 2 - 0.02]} color="#22252a" />)}
  </>

  if (kind === 'Fridge') return <>
    <Box size={[w, h, d]} at={[0, h / 2, 0]} color={color} rough={0.3} metal={0.35} />
    <Soft size={[w - 0.02, h * 0.36, 0.03]} at={[0, h * 0.8, -d / 2 - 0.01]} color={color} />
    <Soft size={[w - 0.02, h * 0.58, 0.03]} at={[0, h * 0.31, -d / 2 - 0.01]} color={color} />
    {[0.42, 0.78].map((y) => <Handle key={y} size={[0.03, h * 0.2, 0.04]} at={[-w * 0.36, h * y, -d / 2 - 0.045]} />)}
  </>

  if (kind === 'Nightstand') return <>
    <Box size={[w, h - 0.08, d]} at={[0, h / 2 + 0.04, 0]} color={color} />
    <Legs w={w} d={d} h={0.08} color="#4a3626" />
    {[0.38, 0.74].map((y) => <group key={y}>
      <Soft size={[w - 0.05, h * 0.3, 0.02]} at={[0, h * y, -d / 2 - 0.006]} color={color} />
      <Handle size={[w * 0.3, 0.02, 0.025]} at={[0, h * y, -d / 2 - 0.03]} />
    </group>)}
    <Round r={0.07} h={0.03} at={[0, h + 0.015, 0]} color="#8a6b3d" />
    <Round r={0.02} h={0.28} at={[0, h + 0.14, 0]} color="#b89a5a" />
    <mesh position={[0, h + 0.34, 0]}>
      <cylinderGeometry args={[0.1, 0.15, 0.18, 24, 1, true]} />
      <meshStandardMaterial color="#fff1cf" emissive="#ffdf99" emissiveIntensity={0.6} side={2} />
    </mesh>
  </>

  if (kind === 'Bookshelf' || kind === 'Shelf') return <>
    <Box size={[w, h, d * 0.4]} at={[0, h / 2, d * 0.3]} color={color} />
    {[-1, 1].map((x) => <Box key={x} size={[0.04, h, d]} at={[x * (w / 2 - 0.02), h / 2, 0]} color={color} />)}
    {[0.05, 0.35, 0.65, 0.98].map((y) => <Box key={y} size={[w, 0.03, d]} at={[0, h * y, 0]} color={color} />)}
    {[0.05, 0.35, 0.65].flatMap((y, row) => Array.from({ length: 7 }, (_, i) => (
      <Box key={`${row}${i}`} size={[w * 0.08, h * (0.18 + (i % 3) * 0.02), d * 0.5]} at={[-w * 0.35 + i * w * 0.095, h * y + h * 0.11, -d * 0.1]}
        color={['#b4544a', '#3d6a8c', '#d8b25a', '#4f7a55'][(i + row) % 4]} />
    )))}
  </>

  if (kind === 'Sink' || kind === 'Basin' || kind === 'KitchenCabinet') return <>
    <Box size={[w, h - 0.14, d - 0.04]} at={[0, h / 2 + 0.01, 0.02]} color={color} />
    <Box size={[w - 0.04, 0.08, d - 0.1]} at={[0, 0.04, 0.03]} color="#3a3a3a" />
    <Doors w={w} h={h - 0.2} d={d - 0.04} y={h / 2} color={color} count={Math.max(1, Math.round(w / 0.5))} />
    {/* столешница */}
    <Box size={[w, 0.05, d]} at={[0, h - 0.035, 0]} color={kind === 'Basin' ? '#f4f6f7' : '#4b4f55'} rough={0.25} />
    {kind !== 'KitchenCabinet' && <>
      <Soft size={[w * 0.6, 0.06, d * 0.55]} at={[0, h - 0.005, -d * 0.04]} color={kind === 'Basin' ? '#ffffff' : '#c3cad0'} />
      <Box size={[w * 0.48, 0.01, d * 0.4]} at={[0, h + 0.027, -d * 0.04]} color="#9fd0e0" rough={0.05} />
      <Handle size={[0.04, 0.24, 0.04]} at={[0, h + 0.11, d * 0.34]} />
      <Handle size={[0.03, 0.03, 0.18]} at={[0, h + 0.22, d * 0.26]} />
    </>}
    {/* зеркало над умывальником */}
    {kind === 'Basin' && <>
      <Box size={[w * 0.85, 0.65, 0.02]} at={[0, h + 0.65, d / 2 - 0.02]} color="#c9ced3" metal={0.8} rough={0.2} />
      <Box size={[w * 0.78, 0.58, 0.02]} at={[0, h + 0.65, d / 2 - 0.035]} color="#dceffa" metal={0.9} rough={0.02} />
    </>}
  </>

  if (kind === 'Washer') return <>
    <Soft size={[w, h, d]} at={[0, h / 2, 0]} color={color} />
    <Box size={[w * 0.9, 0.12, 0.015]} at={[0, h * 0.89, -d / 2 - 0.005]} color="#d5dade" />
    <Box size={[w * 0.22, 0.06, 0.02]} at={[w * 0.2, h * 0.89, -d / 2 - 0.015]} color="#1d2a33" />
    <Round r={0.03} h={0.02} at={[-w * 0.25, h * 0.89, -d / 2 - 0.02]} color="#8b9298" />
    <mesh position={[0, h * 0.45, -d / 2 - 0.015]}>
      <torusGeometry args={[w * 0.27, 0.035, 12, 32]} />
      <meshStandardMaterial color="#c9ced3" metalness={0.8} roughness={0.25} />
    </mesh>
    <mesh position={[0, h * 0.45, -d / 2 - 0.006]} rotation={[0, Math.PI, 0]}>
      <circleGeometry args={[w * 0.25, 32]} />
      <meshStandardMaterial color="#26404f" metalness={0.6} roughness={0.05} />
    </mesh>
  </>

  if (kind === 'ShoeRack') return <>
    {[-1, 1].map((x) => <Box key={x} size={[0.04, h, d]} at={[x * (w / 2 - 0.02), h / 2, 0]} color={color} />)}
    {[0.1, 0.55, 0.98].map((y) => <Box key={y} size={[w, 0.03, d]} at={[0, h * y, 0]} color={color} />)}
    {[0.1, 0.55].flatMap((y, row) => [-0.28, 0.02, 0.3].map((x, i) => (
      <group key={`${row}${i}`}>
        {[-0.06, 0.06].map((side) => <Soft key={side} size={[0.09, 0.08, d * 0.7]} at={[x * w + side, h * y + 0.06, 0]} color={['#2b2a28', '#8a5a3a', '#e9e7e2'][(i + row) % 3]} />)}
      </group>
    )))}
  </>

  if (kind === 'Wardrobe') return <>
    <Box size={[w, h - 0.08, d - 0.03]} at={[0, h / 2 + 0.04, 0.015]} color={color} />
    <Box size={[w - 0.04, 0.08, d - 0.08]} at={[0, 0.04, 0.02]} color="#3a2c20" />
    <Box size={[w + 0.02, 0.05, d]} at={[0, h - 0.02, 0]} color={color} />
    <Doors w={w} h={h - 0.16} d={d - 0.03} y={h / 2 + 0.02} color={color} count={Math.max(2, Math.round(w / 0.55))} />
  </>

  if (kind === 'CoffeeTable' || kind === 'Desk') return <>
    <Soft size={[w, 0.06, d]} at={[0, h - 0.03, 0]} color={color} />
    <Legs w={w} d={d} h={h - 0.06} color="#2b2a28" />
    <Box size={[0.3, 0.035, 0.22]} at={[-w * 0.32, h + 0.02, 0]} color="#e07a4f" />
    <Round r={0.045} h={0.1} at={[w * 0.34, h + 0.05, 0]} color="#f4f2ee" />
    {kind === 'Desk' && <>
      <Box size={[0.55, 0.34, 0.03]} at={[0, h + 0.28, d * 0.22]} color="#15171a" rough={0.3} />
      <Box size={[0.5, 0.29, 0.01]} at={[0, h + 0.28, d * 0.22 - 0.02]} color="#3d6f9e" rough={0.1} />
      <Box size={[0.06, 0.12, 0.05]} at={[0, h + 0.06, d * 0.24]} color="#4a4d52" />
      <Box size={[0.4, 0.02, 0.14]} at={[0, h + 0.01, -d * 0.1]} color="#2b2f36" />
    </>}
  </>

  if (kind === 'Tv') return <>
    <Box size={[w, 0.34, d]} at={[0, 0.27, 0]} color="#8a6a4c" />
    <Box size={[w + 0.02, 0.03, d + 0.01]} at={[0, 0.455, 0]} color="#5d4530" rough={0.35} />
    <Legs w={w} d={d} h={0.1} color="#2b2a28" />
    <Doors w={w} h={0.3} d={d} y={0.27} color="#96755a" count={3} />
    <Box size={[w * 0.9, h * 0.6, 0.05]} at={[0, 0.54 + h * 0.3, d * 0.2]} color="#0d0f12" rough={0.2} />
    <mesh position={[0, 0.54 + h * 0.3, d * 0.2 - 0.027]} rotation={[0, Math.PI, 0]}>
      <planeGeometry args={[w * 0.86, h * 0.55]} />
      <meshStandardMaterial color="#16273a" emissive="#16314d" emissiveIntensity={0.5} metalness={0.5} roughness={0.1} />
    </mesh>
    <Box size={[0.3, 0.07, 0.1]} at={[0, 0.5, d * 0.2]} color="#25282b" />
  </>

  if (kind === 'Rug' || kind === 'Dastarkhan') return <>
    <Box size={[w, 0.02, d]} at={[0, 0.02, 0]} color={color} />
    <Box size={[w * 0.82, 0.022, d * 0.82]} at={[0, 0.022, 0]} color="#e8d5ad" />
    <Box size={[w * 0.72, 0.024, d * 0.72]} at={[0, 0.024, 0]} color={color} />
  </>

  if (kind === 'Toilet') return <>
    {/* чаша, сиденье и бачок */}
    <group position={[0, 0, -d * 0.14]} scale={[1, 1, (d * 0.68) / w]}>
      <mesh position={[0, h * 0.24, 0]} castShadow>
        <cylinderGeometry args={[w * 0.46, w * 0.3, h * 0.48, 32]} />
        <meshStandardMaterial color={color} roughness={0.15} />
      </mesh>
      <mesh position={[0, h * 0.49, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[w * 0.34, w * 0.11, 12, 32]} />
        <meshStandardMaterial color="#ffffff" roughness={0.2} />
      </mesh>
      <Round r={w * 0.26} h={0.01} at={[0, h * 0.48, 0]} color="#a9d8e8" />
    </group>
    <Soft size={[w, h * 0.55, d * 0.26]} at={[0, h * 0.72, d * 0.37]} color={color} />
    <Box size={[w * 0.7, h * 0.46, d * 0.22]} at={[0, h * 0.23, d * 0.33]} color={color} rough={0.15} />
    <Handle size={[0.08, 0.02, 0.05]} at={[0, h, d * 0.36]} />
  </>

  if (kind === 'Shower') return <>
    <Soft size={[w, 0.12, d]} at={[0, 0.06, 0]} color="#f4f6f7" />
    <Round r={0.05} h={0.005} at={[0, 0.125, 0]} color="#8b9298" />
    {/* стекло с металлической рамкой спереди и сбоку */}
    {[{ at: [0, h / 2, -d / 2 + 0.02], size: [w, h - 0.12, 0.015] }, { at: [w / 2 - 0.02, h / 2, 0], size: [0.015, h - 0.12, d] }].map((g, i) => (
      <mesh key={i} position={g.at}>
        <boxGeometry args={g.size} />
        <meshStandardMaterial color="#cdeefa" transparent opacity={0.22} roughness={0.02} metalness={0.3} />
      </mesh>
    ))}
    {[[-w / 2 + 0.02, -d / 2 + 0.02], [w / 2 - 0.02, -d / 2 + 0.02], [w / 2 - 0.02, d / 2 - 0.02]].map(([x, z]) => <Handle key={`${x}${z}`} size={[0.03, h, 0.03]} at={[x, h / 2, z]} />)}
    <Handle size={[0.03, h * 0.9, 0.03]} at={[0, h * 0.45, d / 2 - 0.04]} />
    <Handle size={[0.03, 0.03, 0.2]} at={[0, h * 0.9, d / 2 - 0.13]} />
    <Round r={0.1} h={0.03} at={[0, h * 0.89, d / 2 - 0.22]} color="#c9ced3" />
  </>

  return <>
    <Box size={[w, h, d]} at={[0, h / 2, 0]} color={color} />
    <Box size={[w * 0.04, h * 0.3, 0.03]} at={[w * 0.08, h * 0.6, -d / 2 - 0.02]} color="#44403a" />
  </>
}
