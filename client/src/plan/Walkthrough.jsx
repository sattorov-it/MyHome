import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { PointerLockControls } from '@react-three/drei'
import * as THREE from 'three'
import Furniture3D from './Furniture3D.jsx'
import { T, canStand, holes, roomColors, solidWalls, wallParts } from './geometry.js'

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
    <color attach="background" args={['#cfe3f2']} />
    <ambientLight intensity={1.1} />
    <directionalLight position={[5, 9, 4]} intensity={2.1} />
    <mesh position={[0, -0.1, 0]}><boxGeometry args={[plan.width + 6, 0.1, plan.depth + 6]} /><meshStandardMaterial color="#b9cfa4" /></mesh>

    {plan.spaces.map((s) => <group key={s.id}>
      <mesh position={[X(s.x + s.width / 2), -0.03, Z(s.y + s.depth / 2)]}><boxGeometry args={[s.width, 0.06, s.depth]} /><meshStandardMaterial color={s.floorColor || roomColors[s.kind]} /></mesh>
      {['front', 'back', 'left', 'right'].flatMap((side) => wallParts(s, side, plan.openings).map((p, i) => {
        const middle = (p.a + p.b) / 2
        const length = p.b - p.a
        const y = (p.low + p.high) / 2
        return (
          <mesh key={side + i} position={p.horizontal ? [X(middle), y, Z(p.inside)] : [X(p.inside), y, Z(middle)]}>
            <boxGeometry args={p.horizontal ? [length, p.high - p.low, T] : [T, p.high - p.low, length]} />
            <meshStandardMaterial color={s.wallColor || '#e5e2dc'} />
          </mesh>
        )
      }))}
      {s.products.map((p) => <group key={p.id} position={[X(s.x + p.x), 0, Z(s.y + p.y)]} rotation={[0, -p.rotation * Math.PI / 180, 0]}><Furniture3D item={p} /></group>)}
    </group>)}

    {plan.openings.filter((o) => o.kind === 'Window').map((o, i) => {
      const [low, high] = holes.Window
      return (
        <mesh key={i} position={[X(o.x), (low + high) / 2, Z(o.y)]} rotation={[0, o.horizontal ? 0 : Math.PI / 2, 0]}>
          <boxGeometry args={[o.length, high - low, 0.04]} />
          <meshStandardMaterial color="#7cc4ea" transparent opacity={0.35} />
        </mesh>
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
