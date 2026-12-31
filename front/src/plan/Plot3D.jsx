import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { Bush, Lawn, Tree } from './Scenery.jsx'
import Label from './Label.jsx'
import { texture } from './textures.js'
import { outdoor } from '../labels.js'

function Box({ size, at, color, map, tint, rough = 0.9 }) {
  return (
    <mesh position={at} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={tint || (map ? '#ffffff' : color)} map={map} roughness={rough} />
    </mesh>
  )
}

// Крыша: двускатная, четырёхскатная или плоская
function Roof({ w, d, wall, rise, color, wallColor, shape }) {
  if (shape === 'Flat') return <>
    <Box size={[w + 0.3, 0.16, d + 0.3]} at={[0, wall + 0.08, 0]} color={color} />
    {[-1, 1].map((side) => <Box key={'z' + side} size={[w + 0.3, 0.35, 0.16]} at={[0, wall + 0.33, side * (d / 2 + 0.07)]} color={wallColor} />)}
    {[-1, 1].map((side) => <Box key={'x' + side} size={[0.16, 0.35, d + 0.3]} at={[side * (w / 2 + 0.07), wall + 0.33, 0]} color={wallColor} />)}
  </>

  if (shape === 'Hip') return (
    <mesh position={[0, wall + rise / 2, 0]} scale={[w / 2 + 0.4, 1, d / 2 + 0.4]} castShadow receiveShadow>
      <coneGeometry args={[Math.SQRT2, rise, 4, 1, false, Math.PI / 4]} />
      <meshStandardMaterial color={color} flatShading />
    </mesh>
  )

  const slope = Math.hypot(d / 2 + 0.4, rise)
  const angle = Math.atan2(rise, d / 2 + 0.4)
  const gable = new THREE.Shape()
  gable.moveTo(-d / 2, 0); gable.lineTo(d / 2, 0); gable.lineTo(0, rise * 0.93); gable.closePath()
  return <>
    {[-1, 1].map((side) => (
      <mesh key={side} position={[side * (w / 2 - 0.02), wall, 0]} rotation={[0, Math.PI / 2, 0]}>
        <shapeGeometry args={[gable]} />
        <meshStandardMaterial color={wallColor} side={THREE.DoubleSide} />
      </mesh>
    ))}
    {[-1, 1].map((side) => (
      <group key={side} position={[0, wall + rise / 2 + 0.03, side * (d / 4 + 0.2)]} rotation={[side * angle, 0, 0]}>
        <Box size={[w + 0.7, 0.12, slope]} at={[0, 0, 0]} map={texture('tiles', w + 0.7, slope)} tint={color} />
      </group>
    ))}
    <Box size={[w + 0.75, 0.14, 0.24]} at={[0, wall + rise + 0.06, 0]} color={color} />
  </>
}

// Балкон 2 этажа над входной дверью: плита, перила и дверь
function Balcony({ width }) {
  const posts = Math.round(width / 0.25)
  return <>
    <Box size={[1, 2.2, 0.08]} at={[0, 4.15, 0.02]} color="#ffffff" />
    <Box size={[0.84, 2.08, 0.1]} at={[0, 4.1, 0.03]} color="#5d8fb0" rough={0.15} />
    <Box size={[width, 0.14, 1.2]} at={[0, 3, 0.6]} color="#cfc8bb" />
    {Array.from({ length: posts + 1 }, (_, i) => <Box key={i} size={[0.04, 0.9, 0.04]} at={[-width / 2 + (width / posts) * i, 3.52, 1.16]} color="#3d4348" rough={0.4} />)}
    <Box size={[width + 0.08, 0.08, 0.1]} at={[0, 4, 1.16]} color="#3d4348" rough={0.4} />
    {[-1, 1].map((side) => <Box key={side} size={[0.07, 0.07, 1.16]} at={[(side * width) / 2, 4, 0.58]} color="#3d4348" rough={0.4} />)}
    {[-1, 1].map((side) => [0.35, 0.75].map((z) => <Box key={`${side}-${z}`} size={[0.04, 0.9, 0.04]} at={[(side * width) / 2, 3.52, z]} color="#3d4348" rough={0.4} />))}
  </>
}

// Дом: этажи, окна, дверь и крыша
function House({ w, d, floors, look }) {
  const wall = 3 * floors
  const rise = Math.min(2.4, d * 0.28)
  const windows = Math.max(2, Math.floor(w / 3))

  return <>
    <Box size={[w, wall, d]} at={[0, wall / 2, 0]} color={look.houseColor} />
    <Box size={[w + 0.06, 0.4, d + 0.06]} at={[0, 0.2, 0]} color="#8a8178" />
    {floors > 1 && <Box size={[w + 0.08, 0.14, d + 0.08]} at={[0, 3, 0]} color="#ffffff" />}
    <Roof w={w} d={d} wall={wall} rise={rise} color={look.roofColor} wallColor={look.houseColor} shape={look.roofShape} />
    {look.roofShape !== 'Flat' && <Box size={[0.5, 1.1, 0.5]} at={[w * 0.28, wall + rise * 0.75, -d * 0.18]} color="#9a5340" />}

    {Array.from({ length: floors }, (_, level) => [-1, 1].map((side) => Array.from({ length: windows }, (_, i) => {
      const x = -w / 2 + (w / windows) * (i + 0.5)
      if (level < 2 && side === 1 && Math.abs(x) < 1.1) return null // здесь дверь (и балкон над ней)
      return (
        <group key={`${level}-${side}-${i}`} position={[x, level * 3 + 1.65, side * (d / 2 + 0.02)]}>
          <Box size={[1.3, 1.2, 0.06]} at={[0, 0, 0]} color="#ffffff" />
          <Box size={[1.14, 1.04, 0.08]} at={[0, 0, 0]} color="#5d8fb0" rough={0.15} />
          <Box size={[0.05, 1.04, 0.1]} at={[0, 0, 0]} color="#ffffff" />
          <Box size={[1.4, 0.08, 0.18]} at={[0, -0.64, 0]} color="#b9b1a4" />
        </group>
      )
    })))}

    {floors > 1 && <group position={[0, 0, d / 2]}><Balcony width={Math.min(3.6, w * 0.6)} /></group>}

    <group position={[0, 0, d / 2 + 0.03]}>
      <Box size={[1.2, 2.3, 0.06]} at={[0, 1.15, 0]} color="#ffffff" />
      <Box size={[1, 2.15, 0.1]} at={[0, 1.08, 0]} color="#7a4327" rough={0.6} />
      <Box size={[0.06, 0.18, 0.06]} at={[0.34, 1.05, 0.08]} color="#d9b45a" rough={0.3} />
      <Box size={[1.9, 0.14, 0.8]} at={[0, 0.07, 0.4]} color="#a8a39a" />
    </group>
  </>
}

// Один кусок забора длиной length
function Fence({ length, kind, color }) {
  if (kind === 'Brick') return <>
    <Box size={[length, 1.2, 0.18]} at={[length / 2, 0.6, 0]} map={texture('brick', length, 1.2)} tint={color} />
    <Box size={[length, 0.08, 0.26]} at={[length / 2, 1.24, 0]} color="#8a8178" />
  </>

  const metal = kind === 'Metal'
  const posts = Math.max(2, Math.round(length / (metal ? 0.22 : 0.5)))
  return <>
    {Array.from({ length: posts + 1 }, (_, n) => <Box key={n} size={metal ? [0.04, 1.3, 0.04] : [0.1, 1, 0.05]} at={[(length / posts) * n, metal ? 0.65 : 0.5, 0]} color={color} rough={metal ? 0.4 : 0.9} />)}
    {(metal ? [0.2, 1.15] : [0.75]).map((y) => <Box key={y} size={[length, 0.08, 0.07]} at={[length / 2, y, 0]} color={color} />)}
  </>
}

function Pool({ w, d }) {
  return <>
    <Box size={[w + 0.6, 0.16, d + 0.6]} at={[0, 0.02, 0]} map={texture('paving', w + 0.6, d + 0.6)} />
    <mesh position={[0, 0.11, 0]} receiveShadow>
      <boxGeometry args={[w, 0.02, d]} />
      <meshStandardMaterial map={texture('water', w, d)} roughness={0.08} metalness={0.2} />
    </mesh>
    {[-0.25, 0.25].map((x) => <Box key={x} size={[0.06, 0.7, 0.06]} at={[x, 0.35, d / 2 + 0.05]} color="#c9ced3" rough={0.2} />)}
  </>
}

// Гараж, перед ним машина
function Garage({ w, d, car }) {
  return <>
    <Box size={[w, 2.5, d]} at={[0, 1.25, 0]} color="#d8cdb8" />
    <Box size={[w + 0.3, 0.16, d + 0.3]} at={[0, 2.58, 0]} color="#55504a" />
    {Array.from({ length: 6 }, (_, i) => <Box key={i} size={[w * 0.8, 0.3, 0.06]} at={[0, 0.2 + i * 0.33, d / 2 + 0.02]} color="#9ea5ab" rough={0.4} />)}
    {car && <group position={[0, 0, d / 2 + 1.9]}>
      <Box size={[1.7, 0.55, 3.4]} at={[0, 0.6, 0]} color="#b4232c" rough={0.25} />
      <Box size={[1.55, 0.55, 1.7]} at={[0, 1.12, -0.2]} color="#26333d" rough={0.1} />
      <Box size={[1.6, 0.08, 1.4]} at={[0, 1.42, -0.2]} color="#b4232c" rough={0.25} />
      {[-0.85, 0.85].flatMap((x) => [-1.1, 1.1].map((z) => (
        <mesh key={`${x}${z}`} position={[x, 0.34, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.34, 0.34, 0.24, 20]} />
          <meshStandardMaterial color="#17181a" />
        </mesh>
      )))}
    </group>}
  </>
}

// Терраса: деревянный настил со столом и стульями
function Terrace({ w, d, style }) {
  const posts = [-1, 1].flatMap((x) => [-1, 1].map((z) => [x * (w / 2 - 0.1), z * (d / 2 - 0.1)]))
  return <>
    <Box size={[w, 0.18, d]} at={[0, 0.09, 0]} map={texture('wood', w, d)} />
    {style === 'Railing' && <>
      {Array.from({ length: Math.round(w / 0.3) + 1 }, (_, i) => <Box key={i} size={[0.05, 0.8, 0.05]} at={[-w / 2 + (i * w) / Math.round(w / 0.3), 0.58, d / 2 - 0.04]} color="#f4f1ea" />)}
      <Box size={[w, 0.08, 0.09]} at={[0, 1, d / 2 - 0.04]} color="#f4f1ea" />
      {[-1, 1].map((x) => <Box key={x} size={[0.09, 0.08, d]} at={[x * (w / 2 - 0.04), 1, 0]} color="#f4f1ea" />)}
      {posts.map(([x, z]) => <Box key={`${x}${z}`} size={[0.1, 0.85, 0.1]} at={[x, 0.6, z]} color="#f4f1ea" />)}
    </>}
    {(style === 'Canopy' || style === 'Gazebo') && posts.map(([x, z]) => <Box key={`${x}${z}`} size={[0.14, 2.4, 0.14]} at={[x, 1.38, z]} color="#7a4a2b" />)}
    {style === 'Canopy' && <Box size={[w + 0.2, 0.12, d + 0.2]} at={[0, 2.64, 0]} color="#8d3f30" />}
    {style === 'Gazebo' && (
      <mesh position={[0, 3.05, 0]} scale={[w / 2 + 0.25, 1, d / 2 + 0.25]} castShadow>
        <coneGeometry args={[Math.SQRT2, 0.95, 4, 1, false, Math.PI / 4]} />
        <meshStandardMaterial color="#2f5d46" flatShading />
      </mesh>
    )}
    <mesh position={[0, 0.9, 0]} castShadow>
      <cylinderGeometry args={[0.45, 0.45, 0.06, 24]} />
      <meshStandardMaterial color="#f1ede4" />
    </mesh>
    <Box size={[0.08, 0.7, 0.08]} at={[0, 0.53, 0]} color="#777" />
    {[-0.75, 0.75].map((x) => (
      <group key={x} position={[x, 0.18, 0]}>
        <Box size={[0.42, 0.45, 0.42]} at={[0, 0.22, 0]} color="#8b6b4a" />
        <Box size={[0.08, 0.5, 0.42]} at={[Math.sign(x) * 0.2, 0.68, 0]} color="#8b6b4a" />
      </group>
    ))}
  </>
}

const parts = { Pool, Garage, Terrace }

export default function Plot3D({ plan, look, floors = 1 }) {
  const { plotWidth: pw, plotDepth: pd } = plan
  const X = (x) => x - pw / 2
  const Z = (y) => pd / 2 - y
  const size = Math.max(pw, pd)
  const houseX = X(plan.houseX + plan.width / 2)
  const front = Z(plan.houseY) // передняя стена дома
  const path = pd / 2 - front
  // камера близко, смотрит на дом спереди (чуть сбоку)
  const houseZ = Z(plan.houseY + plan.depth / 2)
  const far = Math.max(plan.width, plan.depth) * 1.25 + floors * 2

  const house = { x: plan.houseX, y: plan.houseY, width: plan.width, depth: plan.depth }
  // ворота перед гаражом: только если от улицы до него ничего не стоит
  const garage = plan.outdoor.find((o) => o.kind === 'Garage')
  const drive = garage && ![house, ...plan.outdoor].some((o) => o !== garage && garage.x < o.x + o.width && garage.x + garage.width > o.x && o.y < garage.y)
    ? { x: garage.x, y: 0, width: garage.width, depth: garage.y } : null
  // проёмы в переднем заборе: калитка напротив двери и ворота для машины
  const gates = [[houseX - 1, houseX + 1], ...(drive ? [[X(drive.x) - 0.2, X(drive.x + drive.width) + 0.2]] : [])].sort((a, b) => a[0] - b[0])
  const frontFence = []
  let start = -pw / 2
  for (const [a, b] of [...gates, [pw / 2, pw / 2]]) {
    if (a - start > 0.1) frontFence.push([start, pd / 2, a - start, true])
    start = Math.max(start, b)
  }

  // деревья ставим вдоль забора, там где нет построек и дороги для машины
  const items = [house, ...plan.outdoor, ...(drive ? [drive] : [])]
  const free = (x, y) => !items.some((o) => x > o.x - 1.4 && x < o.x + o.width + 1.4 && y > o.y - 1.4 && y < o.y + o.depth + 1.4)
  const trees = []
  for (let y = 1.2; y < pd; y += 3.5) for (const x of [1.2, pw - 1.2]) if (free(x, y)) trees.push([x, y])
  for (let x = 4.5; x < pw - 3; x += 3.5) if (free(x, pd - 1.2)) trees.push([x, pd - 1.2])

  // машину рисуем, только если перед гаражом свободно
  const carFits = (g) => g.y >= 3.7 && ![house, ...plan.outdoor].some((o) => o.kind !== 'Garage' && g.x < o.x + o.width && g.x + g.width > o.x && g.y - 3.7 < o.y + o.depth && g.y > o.y)

  return (
    <Canvas shadows="soft" camera={{ position: [houseX + far * 0.35, far * 0.5, front + far], fov: 40 }}>
      <color attach="background" args={['#bfe0f5']} />
      <hemisphereLight args={['#dceeff', '#6b7f4a', 1.3]} />
      <directionalLight position={[size * 0.5, size, size * 0.7]} intensity={2} castShadow shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-size} shadow-camera-right={size} shadow-camera-top={size} shadow-camera-bottom={-size} shadow-bias={-0.0004} />

      <Lawn width={pw} depth={pd} y={-0.05} />
      <Lawn width={size * 4} depth={size * 4} y={-0.12} />

      {path > 0.3 && <Box size={[1.4, 0.04, path]} at={[houseX, 0.02, front + path / 2]} map={texture('paving', 1.4, path)} />}

      {drive && drive.depth > 0.3 && <Box size={[drive.width - 0.4, 0.04, drive.depth]} at={[X(drive.x + drive.width / 2), 0.02, Z(drive.depth / 2)]} map={texture('paving', drive.width, drive.depth)} />}

      <group position={[houseX, 0, houseZ]}><House w={plan.width} d={plan.depth} floors={floors} look={look} /></group>

      {plan.outdoor.map((o, i) => {
        const Part = parts[o.kind]
        const at = [X(o.x + o.width / 2), 0, Z(o.y + o.depth / 2)]
        return (
          <group key={i}>
            <group position={at}><Part w={o.width} d={o.depth} car={o.kind === 'Garage' && carFits(o)} style={look.terrace} /></group>
            <Label size={2} text={outdoor[o.kind]} position={[at[0], o.kind === 'Garage' ? 3.4 : o.kind === 'Terrace' && (look.terrace === 'Gazebo' || look.terrace === 'Canopy') ? 4 : 1.8, at[2]]} />
          </group>
        )
      })}

      {trees.map(([x, y], i) => <Tree key={i} x={X(x)} z={Z(y)} size={i % 2 ? 0.85 : 1.1} />)}
      {Array.from({ length: Math.floor(plan.width / 1.2) }, (_, i) => X(plan.houseX + 0.6 + i * 1.2))
        .filter((x) => Math.abs(x - houseX) > 1.2 && !(drive && x > X(drive.x) - 0.5 && x < X(drive.x + drive.width) + 0.5))
        .map((x) => <Bush key={x} x={x} z={front + 0.5} />)}

      {/* забор с калиткой напротив двери и воротами перед гаражом */}
      {look.fenceKind !== 'None' && [[-pw / 2, -pd / 2, pw, true], ...frontFence, [-pw / 2, -pd / 2, pd, false], [pw / 2, -pd / 2, pd, false]].map(([x, z, length, across], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, across ? 0 : -Math.PI / 2, 0]}>
          <Fence length={length} kind={look.fenceKind} color={look.fenceColor} />
        </group>
      ))}

      <OrbitControls makeDefault target={[houseX, 1.5 * floors, houseZ]} maxPolarAngle={Math.PI / 2.15} minDistance={5} maxDistance={size * 2.5} />
    </Canvas>
  )
}
