import { useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import Door from './Door.jsx'
import Env from './Env.jsx'
import Furniture3D from './Furniture3D.jsx'
import Stairs from './Stairs.jsx'
import Label from './Label.jsx'
import { Bush, Lawn, Tree } from './Scenery.jsx'
import { floorTexture } from './textures.js'
import { T, WALL_HEIGHT, holes, openingsOf, wallParts } from './geometry.js'
import { RISE, clearOfStair, cutHole, doorRoom, findStair } from './stairs.js'

export default function Plan3D({ plan, floors = [plan], roomId, itemId, onRoom, onItem, fullWalls, night }) {
  // нижний этаж всегда со стенами целиком, верхний — по галочке
  const heightOf = (level) => (fullWalls || level < floors.length - 1 ? WALL_HEIGHT : 1.1)
  const [closed, setClosed] = useState({}) // какие двери закрыты щелчком
  const stair = floors.length > 1 ? findStair(floors[0], floors[1]) : null
  const X = (x) => x - plan.width / 2
  const Z = (y) => plan.depth / 2 - y
  const size = Math.max(plan.width, plan.depth)
  const far = floors.length > 1 ? 1.45 : 1 // высокий дом смотрим издалека

  return (
    <Canvas shadows="soft" camera={{ position: [floors.length > 1 ? size * 0.75 : 0, size * 1.05 * far, size * 0.95 * far], fov: 42 }}>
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
                      <meshStandardMaterial color={s.wallColor || '#f2f1ee'} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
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
                    <group key={i} position={[X(o.x), (low + high) / 2, Z(o.y)]} rotation={[0, o.horizontal ? 0 : Math.PI / 2, 0]}>
                      <mesh><boxGeometry args={[o.length, high - low, 0.04]} /><meshStandardMaterial color={night ? '#ffd58a' : '#7cc4ea'} emissive={night ? '#ffb347' : '#000000'} emissiveIntensity={night ? 1.2 : 0} transparent opacity={night ? 0.85 : 0.5} roughness={0.05} /></mesh>
                      {[-o.length / 2, 0, o.length / 2].map((x) => <mesh key={x} position={[x, 0, 0]}><boxGeometry args={[0.05, high - low, 0.12]} /><meshStandardMaterial color="#25282b" /></mesh>)}
                      <mesh position={[0, -(high - low) / 2, 0]}><boxGeometry args={[o.length + 0.12, 0.06, 0.22]} /><meshStandardMaterial color="#25282b" /></mesh>
                    </group>
                  )
                }
                const inward = o.horizontal ? Math.sign(s.y + s.depth / 2 - o.y) : Math.sign(s.x + s.width / 2 - o.x)
                const id = `${level}-${i}`
                return <Door key={i} opening={o} inward={inward} open={!closed[id]} height={Math.min(holes[o.kind][1], heightOf(level))} X={X} Z={Z}
                  onClick={(e) => { e.stopPropagation(); setClosed({ ...closed, [id]: !closed[id] }) }} />
              })}

              {clearOfStair(stair, s).map((item) => (
                <group key={item.id} position={[X(s.x + item.x), 0, Z(s.y + item.y)]} rotation={[0, -item.rotation * Math.PI / 180, 0]}
                  onClick={(e) => { e.stopPropagation(); if (level === 0) { onItem?.(item.id); onRoom?.(s.id) } }}>
                  <Furniture3D item={item} />
                  {item.id === itemId && <mesh position={[0, item.height + 0.25, 0]}><sphereGeometry args={[0.12]} /><meshBasicMaterial color="#c4793a" /></mesh>}
                </group>
              ))}

              {s.kind !== 'Corridor' && level === floors.length - 1 && <Label text={s.name} position={[X(s.x + s.width / 2), heightOf(level) + 0.35, Z(s.y + s.depth / 2)]} />}
            </group>
          ))}
        </group>
      ))}

      {stair && <Stairs stair={stair} X={X} Z={Z} />}

      <OrbitControls makeDefault target={[0, (floors.length - 1) * WALL_HEIGHT / 2, 0]} maxPolarAngle={Math.PI / 2.1} minDistance={3} maxDistance={size * 3} />
    </Canvas>
  )
}
