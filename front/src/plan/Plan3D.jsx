import { useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import Door from './Door.jsx'
import Env from './Env.jsx'
import Furniture3D from './Furniture3D.jsx'
import Stairs from './Stairs.jsx'
import Label from './Label.jsx'
import { Bush, Lawn, Tree } from './Scenery.jsx'
import { floorTexture } from './textures.js'
import { T, WALL_HEIGHT, dropPlace, holes, offWall, openingsOf, snapOpening, wallParts } from './geometry.js'
import { RISE, clearOfStair, cutHole, doorRoom, findStair } from './stairs.js'

export default function Plan3D({ plan, floors = [plan], roomId, itemId, onRoom, onItem, onMove, onMoveOpening, fullWalls, night }) {
  // нижний этаж всегда со стенами целиком, верхний — по галочке
  const heightOf = (level) => (fullWalls || level < floors.length - 1 ? WALL_HEIGHT : 1.6)
  const [closed, setClosed] = useState({}) // какие двери закрыты щелчком
  const [drag, setDrag] = useState(null) // мебель, которую тащат мышью
  const orbit = useRef(null)
  const dragging = useRef(false) // чтобы отпускание мыши сработало один раз
  const [hole, setHole] = useState(null) // окно или дверь, которую тащат
  const stair = floors.length > 1 ? findStair(floors[0], floors[1]) : null
  const X = (x) => x - plan.width / 2
  const Z = (y) => plan.depth / 2 - y
  const size = Math.max(plan.width, plan.depth)
  const far = floors.length > 1 ? 1.45 : 1 // высокий дом смотрим издалека

  // точка пола под курсором
  function onFloorPoint(e, level) {
    const t = (level * RISE - e.ray.origin.y) / e.ray.direction.y
    return { x: e.ray.origin.x + e.ray.direction.x * t, z: e.ray.origin.z + e.ray.direction.z * t }
  }

  function startDrag(e, level, space, item) {
    if (!onMove) return
    e.stopPropagation()
    e.target.setPointerCapture(e.pointerId)
    dragging.current = true
    orbit.current.enabled = false // пока тащим, камера не крутится
    setDrag({ id: item.id, level, space, item, start: onFloorPoint(e, level), dx: 0, dy: 0 })
  }

  function moving(e) {
    if (!drag) return
    e.stopPropagation()
    const p = onFloorPoint(e, drag.level)
    setDrag({ ...drag, dx: p.x - drag.start.x, dy: drag.start.z - p.z })
  }

  function stopDrag(e) {
    if (!drag || !dragging.current) return
    dragging.current = false
    e.stopPropagation()
    orbit.current.enabled = true
    const floor = floors[drag.level]
    if (Math.hypot(drag.dx, drag.dy) > 0.1) onMove(drag.item, dropPlace(floor, drag.space, drag.item, drag.dx, drag.dy), floor.id)
    setDrag(null)
  }

  // окна и двери таскаем по плоскости на той высоте, где их взяли
  function holeEvents(level, opening) {
    if (!onMoveOpening) return {}
    return {
      onPointerDown: (e) => {
        e.stopPropagation()
        e.target.setPointerCapture(e.pointerId)
        orbit.current.enabled = false
        setHole({ level, from: opening, to: opening, height: e.point.y })
      },
      onPointerMove: (e) => {
        if (!hole) return
        e.stopPropagation()
        const t = (hole.height - e.ray.origin.y) / e.ray.direction.y
        const x = e.ray.origin.x + e.ray.direction.x * t + plan.width / 2
        const y = plan.depth / 2 - (e.ray.origin.z + e.ray.direction.z * t)
        setHole({ ...hole, to: snapOpening(floors[hole.level], hole.from, x, y) })
      },
      onPointerUp: (e) => {
        if (!hole) return
        e.stopPropagation()
        orbit.current.enabled = true
        if (Math.hypot(hole.to.x - hole.from.x, hole.to.y - hole.from.y) > 0.1) onMoveOpening(hole.from, hole.to, floors[hole.level].id)
        setHole(null)
      }
    }
  }

  // малый угол камеры, чтобы стены и окна не выглядели кривыми
  return (
    <Canvas shadows="soft" camera={{ position: [floors.length > 1 ? size * 1.2 : 0, size * 1.7 * far, size * 1.55 * far], fov: 26 }}>
      <Env intensity={night ? 0.06 : 0.35} />
      <hemisphereLight args={['#eef6ff', '#8a7a62', night ? 0.25 : 1.1]} />
      {/* днём солнце, ночью слабый лунный свет */}
      <directionalLight position={[size * 0.6, size, size * 0.4]} color={night ? '#8fa8ff' : '#fff1da'} intensity={night ? 0.3 : 1.9} castShadow shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-size} shadow-camera-right={size} shadow-camera-top={size} shadow-camera-bottom={-size} shadow-bias={-0.0005} />

      <Lawn width={plan.width + 7} depth={plan.depth + 7} />
      {[-1, 1].flatMap((x) => [-1, 0, 1].map((z) => (
        <Tree key={`${x}${z}`} x={x * (plan.width / 2 + 2.4)} z={z * (plan.depth / 2 + 1.2)} size={z ? 1 : 0.75} />
      )))}
      {Array.from({ length: Math.floor(plan.width / 1.5) }, (_, i) => <Bush key={i} x={-plan.width / 2 + 0.7 + i * 1.5} z={-plan.depth / 2 - 0.8} />)}

      {floors.map((floor, level) => (
        <group key={level} position={[0, level * RISE, 0]}>
          {floor.spaces.map((s) => (
            <group key={s.id}>
              {/* ночью в каждой комнате горит лампа */}
              {night && <pointLight position={[X(s.x + s.width / 2), 2.2, Z(s.y + s.depth / 2)]} color="#ffc37a" intensity={7} distance={Math.max(s.width, s.depth) * 1.6} />}
              {cutHole(s, level > 0 ? stair : null).map((r, i) => (
                <mesh key={i} position={[X(r.x + r.w / 2), -0.05, Z(r.y + r.d / 2)]} receiveShadow onClick={(e) => { e.stopPropagation(); if (level === 0) onRoom?.(s.id) }}>
                  <boxGeometry args={[r.w, 0.1, r.d]} />
                  {/* выбранный пол подсвечиваем, цвет пользователя сохраняем */}
                  <meshStandardMaterial key={s.floorColor || s.kind} map={s.floorColor ? null : floorTexture({ ...s, width: r.w, depth: r.d })}
                    color={level === 0 && s.id === roomId ? '#f0b67f' : s.floorColor || '#ffffff'} roughness={0.5} />
                </mesh>
              ))}

              {['front', 'back', 'left', 'right'].flatMap((side) => wallParts(s, side, openingsOf(floor, level)).map((p, i) => {
                const height = heightOf(level)
                const under = level < floors.length - 1 // между этажами нет щели
                const high = under && p.high === WALL_HEIGHT ? RISE : Math.min(p.high, height)
                if (high <= p.low) return null
                const middle = (p.a + p.b) / 2
                const length = p.b - p.a
                const at = (y) => p.horizontal ? [X(middle), y, Z(p.inside)] : [X(p.inside), y, Z(middle)]
                return (
                  <group key={side + i}>
                    <mesh castShadow receiveShadow position={at((p.low + high) / 2)}>
                      <boxGeometry args={p.horizontal ? [length, high - p.low, T] : [T, high - p.low, length]} />
                      <meshStandardMaterial color={s.wallColor || '#f2f1ee'} polygonOffset polygonOffsetFactor={p.horizontal ? -1 : 1} polygonOffsetUnits={p.horizontal ? -1 : 1} />
                    </mesh>
                    {/* тёмный верх стены, чтобы стены было лучше видно */}
                    {!under && <mesh position={at(high + 0.015)}>
                      <boxGeometry args={p.horizontal ? [length, 0.03, T + 0.01] : [T + 0.01, 0.03, length]} />
                      <meshStandardMaterial color="#c9c6bf" />
                    </mesh>}
                  </group>
                )
              }))}

              {openingsOf(floor, level).map((o, i) => {
                // окна и двери: каждый проём рисуем один раз, в своей комнате
                if (doorRoom(floor, o)?.id !== s.id) return null
                if (o.kind === 'Window') {
                  const [low, top] = holes.Window
                  const high = Math.min(top, heightOf(level))
                  return (
                    <group key={i} position={[X(o.x), (low + high) / 2, Z(o.y)]} rotation={[0, o.horizontal ? 0 : Math.PI / 2, 0]} {...holeEvents(level, o)}>
                      <mesh><boxGeometry args={[o.length, high - low + 0.2, 0.26]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
                      <mesh><boxGeometry args={[o.length, high - low, 0.04]} /><meshStandardMaterial color={night ? '#ffd58a' : '#7cc4ea'} emissive={night ? '#ffb347' : '#000000'} emissiveIntensity={night ? 1.2 : 0} transparent opacity={night ? 0.85 : 0.5} roughness={0.05} /></mesh>
                      {[-o.length / 2, 0, o.length / 2].map((x) => <mesh key={x} position={[x, 0, 0]}><boxGeometry args={[0.05, high - low, 0.12]} /><meshStandardMaterial color="#f4f1ea" /></mesh>)}
                      <mesh position={[0, -(high - low) / 2, 0]}><boxGeometry args={[o.length + 0.12, 0.06, 0.22]} /><meshStandardMaterial color="#d8d2c6" /></mesh>
                    </group>
                  )
                }
                if (o.kind === 'Arch') return null // открытый проём без двери
                const inward = o.horizontal ? Math.sign(s.y + s.depth / 2 - o.y) : Math.sign(s.x + s.width / 2 - o.x)
                const id = `${level}-${i}`
                return (
                  <group key={i} {...holeEvents(level, o)}>
                    <Door opening={o} inward={inward} open={!closed[id]} height={Math.min(holes[o.kind][1], heightOf(level))} X={X} Z={Z}
                      onClick={(e) => { e.stopPropagation(); if (e.delta < 6) setClosed({ ...closed, [id]: !closed[id] }) }} />
                  </group>
                )
              })}

              {clearOfStair(stair, s).map((item) => {
                // пока тащим, мебель остаётся внутри стен той комнаты, над которой мышь
                let room = s
                let at = offWall(s, item)
                if (drag?.id === item.id) {
                  const place = dropPlace(floor, s, item, drag.dx, drag.dy)
                  room = floor.spaces.find((x) => x.id === place.spaceId)
                  at = offWall(room, { ...item, x: place.x, y: place.y })
                }
                return (
                  <group key={item.id} position={[X(room.x + at.x), 0, Z(room.y + at.y)]} rotation={[0, -item.rotation * Math.PI / 180, 0]}
                    onPointerDown={(e) => startDrag(e, level, s, item)} onPointerMove={moving} onPointerUp={stopDrag}
                    onClick={(e) => { e.stopPropagation(); if (level === 0) { onItem?.(item.id); onRoom?.(s.id) } }}>
                    <Furniture3D item={item} />
                    {item.id === itemId && <mesh position={[0, item.height + 0.25, 0]}><sphereGeometry args={[0.12]} /><meshBasicMaterial color="#c4793a" /></mesh>}
                  </group>
                )
              })}

              {s.kind !== 'Corridor' && level === floors.length - 1 && <Label text={s.name} position={[X(s.x + s.width / 2), heightOf(level) + 0.35, Z(s.y + s.depth / 2)]} />}
            </group>
          ))}
        </group>
      ))}

      {/* куда встанет окно или дверь, которую тащат */}
      {hole && <mesh position={[X(hole.to.x), hole.level * RISE + 0.9, Z(hole.to.y)]} rotation={[0, hole.to.horizontal ? 0 : Math.PI / 2, 0]}>
        <boxGeometry args={[hole.to.length, 1.8, 0.16]} />
        <meshBasicMaterial color="#2f8fff" transparent opacity={0.5} depthTest={false} />
      </mesh>}

      {stair && <Stairs stair={stair} X={X} Z={Z} />}

      <OrbitControls ref={orbit} makeDefault target={[0, (floors.length - 1) * WALL_HEIGHT / 2, 0]} maxPolarAngle={Math.PI / 2.1} minDistance={3} maxDistance={size * 5} />
    </Canvas>
  )
}
