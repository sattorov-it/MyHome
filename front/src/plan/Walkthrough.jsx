import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { PointerLockControls } from '@react-three/drei'
import * as THREE from 'three'
import Door from './Door.jsx'
import Env from './Env.jsx'
import Furniture3D from './Furniture3D.jsx'
import Stairs from './Stairs.jsx'
import { Lawn, Tree } from './Scenery.jsx'
import { floorTexture } from './textures.js'
import { T, WALL_HEIGHT, canStand, holes, openingsOf, solidWalls, wallParts } from './geometry.js'
import { RISE, clearOfStair, cutHole, doorRoom, findStair, inside, stairT, stairWalls } from './stairs.js'

const EYE = 1.65
const WALL = '#f2f1ee'

// Один этаж: пол, потолок, стены, окна и мебель
function Floor({ plan, level, stair, top, X, Z }) {
  const openings = openingsOf(plan, level)
  return (
    <group position={[0, level * RISE, 0]}>
      {plan.spaces.map((s) => <group key={s.id}>
        {/* на 2 этаже в полу отверстие для лестницы */}
        {cutHole(s, level > 0 ? stair : null).map((r, i) => (
          <mesh key={i} position={[X(r.x + r.w / 2), -0.05, Z(r.y + r.d / 2)]}>
            <boxGeometry args={[r.w, 0.1, r.d]} />
            <meshStandardMaterial map={s.floorColor ? null : floorTexture({ ...s, width: r.w, depth: r.d })} color={s.floorColor || '#ffffff'} roughness={0.4} />
          </mesh>
        ))}
        {/* потолок: над лестницей открыто */}
        {cutHole(s, top ? null : stair).map((r, i) => (
          <mesh key={i} position={[X(r.x + r.w / 2), WALL_HEIGHT - 0.01, Z(r.y + r.d / 2)]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[r.w, r.d]} />
            <meshStandardMaterial color="#f6f4ef" emissive="#f6f4ef" emissiveIntensity={0.25} />
          </mesh>
        ))}
        <mesh position={[X(s.x + s.width / 2), WALL_HEIGHT - 0.04, Z(s.y + s.depth / 2)]}>
          <cylinderGeometry args={[0.22, 0.28, 0.08, 24]} />
          <meshStandardMaterial color="#fff6da" emissive="#ffe9ad" emissiveIntensity={1.2} />
        </mesh>
        {['front', 'back', 'left', 'right'].flatMap((side) => wallParts(s, side, openings).map((p, i) => {
          const middle = (p.a + p.b) / 2
          const length = p.b - p.a
          const at = (y) => (p.horizontal ? [X(middle), y, Z(p.inside)] : [X(p.inside), y, Z(middle)])
          const box = (height, thick) => (p.horizontal ? [length, height, thick] : [thick, height, length])
          // стена доходит до пола 2 этажа, чтобы не было щели
          const high = !top && p.high === WALL_HEIGHT ? RISE : p.high
          return (
            <group key={side + i}>
              <mesh position={at((p.low + high) / 2)}>
                <boxGeometry args={box(high - p.low, T)} />
                <meshStandardMaterial color={s.wallColor || WALL} roughness={0.95} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
              </mesh>
              {p.low === 0 && <mesh position={at(0.05)}>
                <boxGeometry args={box(0.1, T + 0.02)} />
                <meshStandardMaterial color="#8a7762" />
              </mesh>}
            </group>
          )
        }))}
        {clearOfStair(stair, s).map((p) => <group key={p.id} position={[X(s.x + p.x), 0, Z(s.y + p.y)]} rotation={[0, -p.rotation * Math.PI / 180, 0]}><Furniture3D item={p} /></group>)}
      </group>)}

      {openings.map((o, i) => {
        // рамы окон и дверные коробки
        const [low, high] = holes[o.kind]
        const half = o.length / 2
        const bar = (key, x, y, width, height, thick = 0.2) => (
          <mesh key={key} position={[x, y, 0]}><boxGeometry args={[width, height, thick]} /><meshStandardMaterial color={o.kind === 'Window' ? '#f4f1ea' : '#6b472c'} /></mesh>
        )
        return (
          <group key={i} position={[X(o.x), 0, Z(o.y)]} rotation={[0, o.horizontal ? 0 : Math.PI / 2, 0]}>
            {bar('left', -half, (low + high) / 2, 0.06, high - low)}
            {bar('right', half, (low + high) / 2, 0.06, high - low)}
            {bar('top', 0, high, o.length + 0.06, 0.06)}
            {o.kind === 'Window' && <>
              {bar('sill', 0, low, o.length + 0.16, 0.06, 0.32)}
              {bar('middle', 0, (low + high) / 2, 0.04, high - low, 0.07)}
              <mesh position={[0, (low + high) / 2, 0]}>
                <boxGeometry args={[o.length, high - low, 0.02]} />
                <meshStandardMaterial color="#bfe4f7" transparent opacity={0.22} roughness={0.05} />
              </mesh>
            </>}
          </group>
        )
      })}
    </group>
  )
}

function HouseScene({ floors, stair, onFloor, touch, keys, doorRef }) {
  const plan = floors[0]
  const controls = useRef()
  const { camera: view, gl } = useThree()
  const level = useRef(0)
  const [open, setOpen] = useState({})
  const openRef = useRef(open)
  openRef.current = open
  const X = (x) => x - plan.width / 2
  const Z = (y) => plan.depth / 2 - y

  // все двери дома
  const doors = useMemo(() => floors.flatMap((floor, lv) => openingsOf(floor, lv)
    .filter((o) => o.kind !== 'Window' && o.kind !== 'Arch')
    .map((o, i) => {
      const room = doorRoom(floor, o) || floor.spaces[0]
      const inward = o.horizontal ? Math.sign(room.y + room.depth / 2 - o.y) : Math.sign(room.x + room.width / 2 - o.x)
      return { id: `${lv}-${i}`, level: lv, o, inward }
    })), [floors])

  const walls = useMemo(() => floors.map((floor, lv) => [
    ...solidWalls({ ...floor, openings: openingsOf(floor, lv) }),
    ...(stair ? stairWalls(stair, lv) : [])
  ]), [floors, stair])

  // закрытая дверь не пропускает
  const closed = (lv) => doors.filter((d) => d.level === lv && !openRef.current[d.id]).map(({ o }) => (o.horizontal
    ? { x1: o.x - o.length / 2, x2: o.x + o.length / 2, y1: o.y - T / 2, y2: o.y + T / 2 }
    : { x1: o.x - T / 2, x2: o.x + T / 2, y1: o.y - o.length / 2, y2: o.y + o.length / 2 }))

  useEffect(() => {
    // открыть или закрыть ближайшую дверь перед собой
    function useDoor() {
      const camera = touch ? view : controls.current?.camera
      if (!camera || (!touch && !controls.current.isLocked)) return
      const look = new THREE.Vector3()
      camera.getWorldDirection(look); look.y = 0; look.normalize()
      let best = null
      for (const d of doors) {
        if (d.level !== level.current) continue
        const to = new THREE.Vector3(X(d.o.x) - camera.position.x, 0, Z(d.o.y) - camera.position.z)
        const far = to.length()
        if (far > 2.2 || to.normalize().dot(look) < 0.4) continue
        if (!best || far < best.far) best = { ...d, far }
      }
      // нельзя закрыть дверь, стоя в проёме
      if (best && !(openRef.current[best.id] && best.far < 0.45)) setOpen((o) => ({ ...o, [best.id]: !o[best.id] }))
    }
    const down = (e) => { keys.current[e.code] = true; if (e.code === 'KeyE' && !e.repeat) useDoor() }
    const up = (e) => { keys.current[e.code] = false }
    const click = () => { if (!touch) useDoor() }
    doorRef.current = useDoor // кнопка «Дверь» на телефоне
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('mousedown', click)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('mousedown', click) }
  }, [doors])

  // на телефоне осматриваемся, проводя пальцем по сцене
  useEffect(() => {
    if (!touch) return
    const area = gl.domElement
    let last = null
    const start = (e) => { last = e.touches[0] }
    const move = (e) => {
      const now = e.touches[0]
      view.rotation.order = 'YXZ'
      view.rotation.y += (now.clientX - last.clientX) * 0.006
      view.rotation.x = THREE.MathUtils.clamp(view.rotation.x + (now.clientY - last.clientY) * 0.004, -1.2, 1.2)
      last = now
    }
    area.style.touchAction = 'none'
    area.addEventListener('touchstart', start); area.addEventListener('touchmove', move)
    return () => { area.removeEventListener('touchstart', start); area.removeEventListener('touchmove', move) }
  }, [touch, view, gl])

  useFrame(({ camera }, delta) => {
    if (!touch && !controls.current?.isLocked) return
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
    const all = [...walls[level.current], ...closed(level.current)]
    let x = camera.position.x + plan.width / 2
    let y = plan.depth / 2 - camera.position.z
    if (canStand(all, x + move.x, y)) x += move.x
    if (canStand(all, x, y - move.z)) y -= move.z
    // дальше двора вокруг дома не уходим
    x = THREE.MathUtils.clamp(x, -3, plan.width + 3)
    y = THREE.MathUtils.clamp(y, -3, plan.depth + 3)

    // на лестнице высота растёт постепенно
    let feet = level.current * RISE
    if (stair && inside(stair, x, y)) {
      const t = THREE.MathUtils.clamp(stairT(stair, x, y), 0, 1)
      feet = t * RISE
      const now = t > 0.5 ? 1 : 0
      if (now !== level.current) { level.current = now; onFloor(now) }
    }
    camera.position.set(X(x), feet + EYE, Z(y))
  })

  return <>
    {!touch && <PointerLockControls ref={controls} />}
    <Env intensity={0.3} />
    <color attach="background" args={['#bfe0f5']} />
    <hemisphereLight args={['#fff8ee', '#9a948a', 1.1]} />
    <directionalLight position={[5, 9, 4]} color="#fff0d6" intensity={1} />

    <Lawn width={plan.width + 30} depth={plan.depth + 30} />
    {[-1, 1].flatMap((side) => [-0.6, -0.2, 0.2, 0.6].map((part) => <group key={`${side}${part}`}>
      <Tree x={part * plan.width} z={side * (plan.depth / 2 + 5)} size={1.3} />
      <Tree x={side * (plan.width / 2 + 5)} z={part * plan.depth} />
    </group>))}

    {floors.map((floor, lv) => <Floor key={lv} plan={floor} level={lv} stair={stair} top={lv === floors.length - 1} X={X} Z={Z} />)}
    {doors.map((d) => <group key={d.id} position={[0, d.level * RISE, 0]}>
      <Door opening={d.o} inward={d.inward} open={!!open[d.id]} height={holes[d.o.kind][1]} X={X} Z={Z} />
    </group>)}
    {stair && <Stairs stair={stair} X={X} Z={Z} />}
  </>
}

export default function Walkthrough({ floors }) {
  const plan = floors[0]
  const [floor, setFloor] = useState(0)
  const stair = useMemo(() => (floors.length > 1 ? findStair(floors[0], floors[1]) : null), [floors[0].id, floors[1]?.id])
  // начинаем у входной двери
  const door = plan.openings.find((o) => o.kind === 'Entrance')
  const start = door
    ? [door.x - plan.width / 2, EYE, plan.depth / 2 - (door.y + 0.6)]
    : [0, EYE, 0]
  const house = stair ? floors : [plan]
  // телефон или планшет: нет мыши и клавиатуры
  const touch = window.matchMedia('(pointer: coarse)').matches
  const keys = useRef({})
  const doorRef = useRef()
  // кнопка действует, пока на неё нажимают
  const hold = (code) => ({
    onPointerDown: () => { keys.current[code] = true },
    onPointerUp: () => { keys.current[code] = false },
    onPointerLeave: () => { keys.current[code] = false },
    onPointerCancel: () => { keys.current[code] = false },
    onContextMenu: (e) => e.preventDefault()
  })

  return <div className="walkthrough-shell">
    <div className="walkthrough-hud">
      <b>Прогулка · {plan.width.toFixed(1)} × {plan.depth.toFixed(1)} м</b>
      <span>{touch ? 'Кнопки — идти · палец по экрану — смотреть' : 'WASD — движение · мышь — обзор · E или щелчок — открыть/закрыть дверь · Esc — выйти'}</span>
      <span className="door-state">{stair ? `Этаж ${floor + 1}` : floors.length > 1 ? 'Для лестницы нет места в этом плане' : '1 этаж'}</span>
    </div>
    <Canvas key={house.map((p) => p.id).join('-') + house.length} camera={{ position: start, rotation: [0, 0, 0], fov: 76 }}>
      <HouseScene floors={house} stair={stair} onFloor={setFloor} touch={touch} keys={keys} doorRef={doorRef} />
    </Canvas>
    {touch ? <div className="walk-pad">
      <button aria-label="Вперёд" {...hold('KeyW')}>▲</button>
      <button aria-label="Влево" {...hold('KeyA')}>◀</button>
      <button aria-label="Назад" {...hold('KeyS')}>▼</button>
      <button aria-label="Вправо" {...hold('KeyD')}>▶</button>
      <button className="walk-door" onClick={() => doorRef.current()}>Дверь</button>
    </div> : <div className="walkthrough-start">Нажми на сцену, чтобы захватить мышь и начать прогулку</div>}
  </div>
}
