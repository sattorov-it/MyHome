import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import House from './House.jsx'
import { HEIGHT, wallBoxes } from './plan.js'

const EYE = 1.6
const BODY = 0.22 // насколько близко можно подойти к стене
const keys = {
  KeyW: [1, 0], ArrowUp: [1, 0], KeyS: [-1, 0], ArrowDown: [-1, 0],
  KeyD: [0, 1], ArrowRight: [0, 1], KeyA: [0, -1], ArrowLeft: [0, -1]
}

function Player({ plan }) {
  const pressed = useRef(new Set())
  const look = useRef({ yaw: -Math.PI / 2, pitch: -0.05, drag: false })
  // Стены, в которые нельзя войти (всё, что стоит на полу)
  const solid = useMemo(() => plan.spaces.flatMap((s) => wallBoxes(plan, s)).filter((b) => b.low < 1), [plan])

  useEffect(() => {
    const down = (e) => { if (keys[e.code] && e.target.tagName !== 'INPUT') { e.preventDefault(); pressed.current.add(e.code) } }
    const up = (e) => pressed.current.delete(e.code)
    const press = (e) => { look.current.drag = e.target.tagName === 'CANVAS' }
    const release = () => { look.current.drag = false }
    const turn = (e) => {
      const l = look.current
      if (!l.drag) return
      l.yaw -= e.movementX * 0.005
      l.pitch = Math.max(-1.2, Math.min(1.2, l.pitch - e.movementY * 0.005))
    }
    const events = [['keydown', down], ['keyup', up], ['pointerdown', press], ['pointerup', release], ['pointermove', turn]]
    events.forEach(([name, fn]) => window.addEventListener(name, fn))
    return () => events.forEach(([name, fn]) => window.removeEventListener(name, fn))
  }, [])

  const blocked = (x, z) => solid.some((b) => Math.abs(x - b.x) < b.w / 2 + BODY && Math.abs(z - b.z) < b.d / 2 + BODY)

  useFrame(({ camera }, delta) => {
    const { yaw, pitch } = look.current
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    let forward = 0
    let side = 0
    for (const code of pressed.current) {
      forward += keys[code][0]
      side += keys[code][1]
    }
    const speed = 2.6 * Math.min(delta, 0.05)
    const x = camera.position.x + (-Math.sin(yaw) * forward + Math.cos(yaw) * side) * speed
    const z = camera.position.z + (-Math.cos(yaw) * forward - Math.sin(yaw) * side) * speed
    // По осям отдельно, чтобы скользить вдоль стены
    if (!blocked(x, camera.position.z)) camera.position.x = x
    if (!blocked(camera.position.x, z)) camera.position.z = z
  })
  return null
}

export default function Walk({ plan }) {
  // Начинаем в коридоре
  const start = plan.spaces.find((s) => s.kind === 'Corridor') || plan.spaces[0]
  const position = [start.x + 0.8 - plan.width / 2, EYE, plan.depth / 2 - start.y - start.depth / 2]

  return (
    <Canvas key={plan.id} camera={{ position, fov: 75, near: 0.05 }}>
      <color attach="background" args={['#9fc3e8']} />
      <ambientLight intensity={1.2} />
      <directionalLight position={[4, 9, 3]} intensity={0.9} />
      {plan.spaces.map((s) => <pointLight key={s.id} position={[s.x + s.width / 2 - plan.width / 2, HEIGHT - 0.3, plan.depth / 2 - s.y - s.depth / 2]} intensity={2.5} distance={5} />)}
      <House plan={plan} height={HEIGHT} />
      <Player plan={plan} />
    </Canvas>
  )
}
