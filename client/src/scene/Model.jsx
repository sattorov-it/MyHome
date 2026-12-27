import { useEffect, useMemo } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { CanvasTexture, SRGBColorSpace } from 'three'
import House from './House.jsx'
import { HEIGHT } from './plan.js'

// Название комнаты: текст рисуется в картинку
function Label({ text, position }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 96
    const c = canvas.getContext('2d')
    c.fillStyle = '#10131acc'
    c.beginPath()
    c.roundRect(56, 12, 400, 72, 36)
    c.fill()
    c.fillStyle = '#ffffff'
    c.font = 'bold 42px system-ui, sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(text, 256, 50, 370)
    const result = new CanvasTexture(canvas)
    result.colorSpace = SRGBColorSpace
    return result
  }, [text])
  useEffect(() => () => texture.dispose(), [texture])

  return (
    <sprite position={position} scale={[2.4, 0.45, 1]} raycast={() => null}>
      <spriteMaterial map={texture} depthTest={false} />
    </sprite>
  )
}

export default function Model({ full, evening, ...props }) {
  const { plan } = props
  const height = full ? HEIGHT : 1.1
  const size = Math.max(plan.width, plan.depth)

  return (
    <Canvas shadows camera={{ position: [size * 0.55, size * 0.95, size * 0.85], fov: 42 }}>
      <color attach="background" args={[evening ? '#0b0f1c' : '#1b2334']} />
      <ambientLight intensity={evening ? 0.5 : 1.3} color={evening ? '#8ea2d8' : '#ffffff'} />
      <directionalLight position={[size * 0.6, size, size * 0.4]} intensity={evening ? 0.6 : 1.7} color={evening ? '#ff9d5c' : '#fff6e8'} castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-size} shadow-camera-right={size} shadow-camera-top={size} shadow-camera-bottom={-size} shadow-bias={-0.0005} />
      <mesh position={[0, -0.12, 0]} receiveShadow>
        <boxGeometry args={[plan.width + 3, 0.1, plan.depth + 3]} />
        <meshStandardMaterial color="#4f6f52" />
      </mesh>
      <House {...props} height={height} />
      {plan.spaces.filter((s) => s.kind !== 'Corridor').map((s) => (
        <group key={s.id}>
          <Label text={s.name} position={[s.x + s.width / 2 - plan.width / 2, height + 0.4, plan.depth / 2 - s.y - s.depth / 2]} />
          {evening && <pointLight position={[s.x + s.width / 2 - plan.width / 2, 2.2, plan.depth / 2 - s.y - s.depth / 2]} intensity={5} distance={6} color="#ffcf8a" />}
        </group>
      ))}
      <OrbitControls makeDefault maxPolarAngle={Math.PI / 2.1} minDistance={3} maxDistance={size * 3} />
    </Canvas>
  )
}
