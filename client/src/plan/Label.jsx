import { useEffect, useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'

// Номи хона дар 3D: матн ба расм кашида мешавад
export default function Label({ text, position }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 96
    const c = canvas.getContext('2d')
    c.font = 'bold 44px system-ui, sans-serif'
    const width = Math.min(500, c.measureText(text).width + 40)
    c.fillStyle = '#ffffffe6'
    c.beginPath()
    c.roundRect((512 - width) / 2, 12, width, 72, 36)
    c.fill()
    c.fillStyle = '#173f35'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(text, 256, 50, 460)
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
