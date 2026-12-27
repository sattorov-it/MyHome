import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { PointerLockControls } from '@react-three/drei'
import * as THREE from 'three'
import Furniture3D from './Furniture3D.jsx'

function HouseScene({ plan, onDoor, doorOpen }) {
  const controls = useRef()
  const keys = useRef({})
  const doors = useMemo(() => plan.openings.filter(o => o.kind === 'Door' || o.kind === 'Entrance'), [plan])
  useEffect(() => {
    const down = e => { keys.current[e.code] = true; if (e.code === 'KeyE') onDoor() }
    const up = e => { keys.current[e.code] = false }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [onDoor])
  useFrame((state, delta) => {
    const camera = state.camera
    if (!controls.current?.isLocked) return
    const speed = 3.2 * Math.min(delta, .05)
    const direction = new THREE.Vector3()
    camera.getWorldDirection(direction); direction.y = 0; direction.normalize()
    const right = new THREE.Vector3().crossVectors(direction, camera.up).normalize()
    const move = new THREE.Vector3()
    if (keys.current.KeyW || keys.current.ArrowUp) move.add(direction)
    if (keys.current.KeyS || keys.current.ArrowDown) move.sub(direction)
    if (keys.current.KeyD || keys.current.ArrowRight) move.add(right)
    if (keys.current.KeyA || keys.current.ArrowLeft) move.sub(right)
    if (move.lengthSq()) {
      move.normalize().multiplyScalar(speed)
      const nx = THREE.MathUtils.clamp(camera.position.x + move.x, -plan.width / 2 + .35, plan.width / 2 - .35)
      const nz = THREE.MathUtils.clamp(camera.position.z + move.z, -plan.depth / 2 + .35, plan.depth / 2 - .35)
      camera.position.set(nx, 1.65, nz)
    }
  })
  const X = x => x - plan.width / 2
  const Z = y => plan.depth / 2 - y
  return <>
    <PointerLockControls ref={controls} />
    <ambientLight intensity={1.1} />
    <directionalLight position={[5, 9, 4]} intensity={2.1} castShadow />
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.06,0]} receiveShadow><planeGeometry args={[plan.width,plan.depth]} /><meshStandardMaterial color="#b7a58e" /></mesh>
    {plan.spaces.map(s => <group key={s.id}>
      <mesh position={[X(s.x+s.width/2),-.015,Z(s.y+s.depth/2)]}><boxGeometry args={[s.width,.04,s.depth]} /><meshStandardMaterial color={s.floorColor || '#c8b99f'} /></mesh>
      {[
        [X(s.x+s.width/2),1.4,Z(s.y),s.width,2.8,.12],
        [X(s.x+s.width/2),1.4,Z(s.y+s.depth),s.width,2.8,.12],
        [X(s.x),1.4,Z(s.y+s.depth/2),.12,2.8,s.depth],
        [X(s.x+s.width),1.4,Z(s.y+s.depth/2),.12,2.8,s.depth]
      ].map((w,i)=><mesh key={i} position={w.slice(0,3)} castShadow><boxGeometry args={w.slice(3)} /><meshStandardMaterial color={s.wallColor || '#e5e2dc'} /></mesh>)}
      {s.products.map(p=><group key={p.id} position={[X(s.x+p.x),0,Z(s.y+p.y)]} rotation={[0,-p.rotation*Math.PI/180,0]}><Furniture3D item={p}/></group>)}
    </group>)}
    {doors.map((d,i)=><group key={i} position={[X(d.x || 0),0,Z(d.y || 0)]} rotation={[0,doorOpen ? -Math.PI/2 : 0,0]}><mesh position={[.42,1,0]}><boxGeometry args={[d.length || .84,2,.07]}/><meshStandardMaterial color="#8b5a36" /></mesh></group>)}
  </>
}

export default function Walkthrough({ plan }) {
  const [doorState,setDoorState] = useState(false)
  const toggleDoor = () => setDoorState(v=>!v)
  return <div className="walkthrough-shell">
    <div className="walkthrough-hud"><b>Walkthrough · {plan.width.toFixed(1)} × {plan.depth.toFixed(1)} м</b><span>WASD — движение · мышь — обзор · E — взаимодействие · ESC — выйти</span><span className="door-state">{doorState ? 'Дверь открыта' : 'Дверь закрыта'}</span></div>
    <Canvas camera={{position:[0,1.65,Math.max(1,plan.depth/2-1)],fov:76}} shadows><HouseScene plan={plan} onDoor={toggleDoor} doorOpen={doorState}/></Canvas>
    <div className="walkthrough-start">Нажми на сцену, чтобы захватить мышь и начать прогулку</div>
  </div>
}
