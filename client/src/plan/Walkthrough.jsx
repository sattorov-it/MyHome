import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { PointerLockControls } from '@react-three/drei'
import * as THREE from 'three'
import Furniture3D from './Furniture3D.jsx'
import { Lawn, Tree } from './Scenery.jsx'
import { floorTexture } from './textures.js'
import { T, WALL_HEIGHT, canStand, holes, solidWalls, wallParts } from './geometry.js'

// цвет краски на стенах в разных комнатах
const paint = { Living: '#e9dcc3', Bedroom: '#d9dde8', Kids: '#dbe8d4', Kitchen: '#efe6cf', Bathroom: '#d3e4e6', Hall: '#e8e0d4' }

function HouseScene({ plan }) {
  const controls = useRef()
  const keys = useRef({})
  const walls = useMemo(() => solidWalls(plan), [plan])
  const X = (x) => x - plan.width / 2
  const Z = (y) => plan.depth / 2 - y

  useEffect(() => {
    const down = (e) => { keys.current[e.code] = true }
    const up = (e) => { keys.current[e.code] = false }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [])

  useFrame(({ camera }, delta) => {
    if (!controls.current?.isLocked) return
    const direction = new THREE.Vector3()
    camera.getWorldDirection(direction); direction.y = 0; direction.normalize()
    const right = new THREE.Vector3().crossVectors(direction, camera.up).normalize()
    const move = new THREE.Vector3()
    if (keys.current.KeyW || keys.current.ArrowUp) move.add(direction)
    if (keys.current.KeyS || keys.current.ArrowDown) move.sub(direction)
    if (keys.current.KeyD || keys.current.ArrowRight) move.add(right)
    if (keys.current.KeyA || keys.current.ArrowLeft) move.sub(right)
    if (!move.lengthSq()) return
    move.normalize().multiplyScalar(3.2 * Math.min(delta, 0.05))

    // по x и по y проверяем отдельно, чтобы вдоль стены можно было скользить
    let x = camera.position.x + plan.width / 2
    let y = plan.depth / 2 - camera.position.z
    if (canStand(walls, x + move.x, y)) x += move.x
    if (canStand(walls, x, y - move.z)) y -= move.z
    // дальше двора вокруг дома не уходим
    x = THREE.MathUtils.clamp(x, -3, plan.width + 3)
    y = THREE.MathUtils.clamp(y, -3, plan.depth + 3)
    camera.position.set(X(x), 1.65, Z(y))
  })

  return <>
    <PointerLockControls ref={controls} />
    <color attach="background" args={['#bfe0f5']} />
    <hemisphereLight args={['#fff6e8', '#9c8466', 1.5]} />
    <directionalLight position={[5, 9, 4]} color="#fff0d6" intensity={1.3} />

    {/* двор за окнами */}
    <Lawn width={plan.width + 30} depth={plan.depth + 30} />
    {[-1, 1].flatMap((side) => [-0.6, -0.2, 0.2, 0.6].map((part) => <group key={`${side}${part}`}>
      <Tree x={part * plan.width} z={side * (plan.depth / 2 + 5)} size={1.3} />
      <Tree x={side * (plan.width / 2 + 5)} z={part * plan.depth} />
    </group>))}

    {/* потолок */}
    <mesh position={[0, WALL_HEIGHT + 0.03, 0]}>
      <boxGeometry args={[plan.width, 0.05, plan.depth]} />
      <meshStandardMaterial color="#f6f3ec" emissive="#f6f3ec" emissiveIntensity={0.35} />
    </mesh>

    {plan.spaces.map((s) => <group key={s.id}>
      <mesh position={[X(s.x + s.width / 2), -0.03, Z(s.y + s.depth / 2)]}>
        <boxGeometry args={[s.width, 0.06, s.depth]} />
        <meshStandardMaterial map={s.floorColor ? null : floorTexture(s)} color={s.floorColor || '#ffffff'} roughness={0.45} />
      </mesh>
      {/* люстра */}
      <group position={[X(s.x + s.width / 2), WALL_HEIGHT, Z(s.y + s.depth / 2)]}>
        <mesh position={[0, -0.04, 0]}>
          <cylinderGeometry args={[0.22, 0.28, 0.08, 24]} />
          <meshStandardMaterial color="#fff6da" emissive="#ffe9ad" emissiveIntensity={1.2} />
        </mesh>
      </group>
      {['front', 'back', 'left', 'right'].flatMap((side) => wallParts(s, side, plan.openings).map((p, i) => {
        const middle = (p.a + p.b) / 2
        const length = p.b - p.a
        const at = (y) => (p.horizontal ? [X(middle), y, Z(p.inside)] : [X(p.inside), y, Z(middle)])
        const box = (height, thick) => (p.horizontal ? [length, height, thick] : [thick, height, length])
        return (
          <group key={side + i}>
            <mesh position={at((p.low + p.high) / 2)}>
              <boxGeometry args={box(p.high - p.low, T)} />
              <meshStandardMaterial color={s.wallColor || paint[s.kind] || '#e5e2dc'} roughness={0.95} />
            </mesh>
            {/* плинтус */}
            {p.low === 0 && <mesh position={at(0.05)}>
              <boxGeometry args={box(0.1, T + 0.02)} />
              <meshStandardMaterial color="#7a5c41" />
            </mesh>}
          </group>
        )
      }))}
      {/* картина на дальней стене зала и спальни */}
      {['Living', 'Bedroom', 'Kids'].includes(s.kind) && !plan.openings.some((o) => o.horizontal && Math.abs(o.y - s.y - s.depth) < 0.1) && (
        <group position={[X(s.x + s.width / 2), 1.75, Z(s.y + s.depth) + T + 0.02]}>
          <mesh><boxGeometry args={[1.1, 0.75, 0.04]} /><meshStandardMaterial color="#5b4330" /></mesh>
          <mesh position={[0, 0, 0.022]}><planeGeometry args={[0.96, 0.61]} /><meshStandardMaterial color="#9cc3dd" /></mesh>
          <mesh position={[0, -0.17, 0.024]}><planeGeometry args={[0.96, 0.27]} /><meshStandardMaterial color="#6f9a57" /></mesh>
          <mesh position={[0.22, 0.12, 0.026]}><circleGeometry args={[0.09, 24]} /><meshStandardMaterial color="#f4d35e" /></mesh>
        </group>
      )}
      {s.products.map((p) => <group key={p.id} position={[X(s.x + p.x), 0, Z(s.y + p.y)]} rotation={[0, -p.rotation * Math.PI / 180, 0]}><Furniture3D item={p} /></group>)}
    </group>)}

    {plan.openings.map((o, i) => {
      // рамы окон и дверные коробки
      const [low, high] = holes[o.kind]
      const half = o.length / 2
      const bar = (key, x, y, width, height, color = '#fbfaf6', thick = 0.2) => (
        <mesh key={key} position={[x, y, 0]}><boxGeometry args={[width, height, thick]} /><meshStandardMaterial color={color} /></mesh>
      )
      return (
        <group key={i} position={[X(o.x), 0, Z(o.y)]} rotation={[0, o.horizontal ? 0 : Math.PI / 2, 0]}>
          {bar('left', -half, (low + high) / 2, 0.07, high - low)}
          {bar('right', half, (low + high) / 2, 0.07, high - low)}
          {bar('top', 0, high, o.length + 0.07, 0.07)}
          {o.kind === 'Window' && <>
            {bar('sill', 0, low, o.length + 0.16, 0.06, '#fbfaf6', 0.34)}
            {bar('middle', 0, (low + high) / 2, 0.04, high - low, '#fbfaf6', 0.07)}
            <mesh position={[0, (low + high) / 2, 0]}>
              <boxGeometry args={[o.length, high - low, 0.02]} />
              <meshStandardMaterial color="#bfe4f7" transparent opacity={0.22} roughness={0.05} />
            </mesh>
          </>}
        </group>
      )
    })}
  </>
}

export default function Walkthrough({ plan }) {
  // начинаем у входной двери
  const door = plan.openings.find((o) => o.kind === 'Entrance')
  const start = door
    ? [door.x - plan.width / 2, 1.65, plan.depth / 2 - (door.y + 0.6)]
    : [0, 1.65, 0]

  return <div className="walkthrough-shell">
    <div className="walkthrough-hud"><b>Прогулка · {plan.width.toFixed(1)} × {plan.depth.toFixed(1)} м</b><span>WASD — движение · мышь — обзор · Esc — выйти</span></div>
    <Canvas key={plan.id} camera={{ position: start, rotation: [0, 0, 0], fov: 76 }}><HouseScene plan={plan} /></Canvas>
    <div className="walkthrough-start">Нажми на сцену, чтобы захватить мышь и начать прогулку</div>
  </div>
}
