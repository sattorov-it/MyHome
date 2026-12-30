import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

// Мягкий отражённый свет, чтобы поверхности выглядели живее
export default function Env({ intensity = 0.4 }) {
  const { gl, scene } = useThree()
  useEffect(() => {
    const maker = new THREE.PMREMGenerator(gl)
    const map = maker.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = map
    scene.environmentIntensity = intensity
    return () => { scene.environment = null; map.dispose(); maker.dispose() }
  }, [gl, scene, intensity])
  return null
}
