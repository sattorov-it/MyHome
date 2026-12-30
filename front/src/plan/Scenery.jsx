import { texture } from './textures.js'

// Дерево: ствол и три зелёных шара
export function Tree({ x, z, size = 1 }) {
  return (
    <group position={[x, 0, z]} scale={size}>
      <mesh position={[0, 0.8, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.18, 1.6, 10]} />
        <meshStandardMaterial color="#6b4a2f" roughness={1} />
      </mesh>
      {[[0, 2.1, 0, 0.9], [0.45, 1.75, 0.2, 0.6], [-0.4, 1.8, -0.25, 0.65]].map(([px, py, pz, r], i) => (
        <mesh key={i} position={[px, py, pz]} castShadow>
          <icosahedronGeometry args={[r, 1]} />
          <meshStandardMaterial color={i ? '#4d7f36' : '#5c9140'} flatShading roughness={1} />
        </mesh>
      ))}
    </group>
  )
}

export function Bush({ x, z }) {
  return (
    <mesh position={[x, 0.22, z]} castShadow>
      <icosahedronGeometry args={[0.32, 1]} />
      <meshStandardMaterial color="#4a7a33" flatShading roughness={1} />
    </mesh>
  )
}

// Лужайка вокруг дома
export function Lawn({ width, depth, y = -0.12 }) {
  return (
    <mesh position={[0, y, 0]} receiveShadow>
      <boxGeometry args={[width, 0.1, depth]} />
      <meshStandardMaterial map={texture('grass', width, depth)} roughness={1} />
    </mesh>
  )
}
