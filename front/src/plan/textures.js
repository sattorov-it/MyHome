// Рисунки для поверхностей (дерево, плитка, трава и т. д.) рисуем сами на canvas
import * as THREE from 'three'

// случайные числа, но всегда одинаковые, чтобы рисунок не менялся
let seed = 1
const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

function speckles(c, count, colors, size) {
  for (let i = 0; i < count; i++) {
    c.fillStyle = colors[Math.floor(random() * colors.length)]
    c.fillRect(random() * 256, random() * 256, size, size)
  }
}

// размер куска в метрах и как его нарисовать
const kinds = {
  wood: [1.6, (c) => {
    for (let row = 0; row < 8; row++) {
      const y = row * 32
      const shift = random() * 256
      c.fillStyle = `hsl(34, 26%, ${70 + random() * 10}%)`
      c.fillRect(0, y, 256, 32)
      for (let i = 0; i < 14; i++) {
        c.fillStyle = 'rgba(80, 45, 20, 0.18)'
        c.fillRect(random() * 256, y + random() * 30, 30 + random() * 90, 1)
      }
      c.fillStyle = 'rgba(50, 28, 12, 0.55)'
      c.fillRect(0, y, 256, 1.5)
      c.fillRect(shift, y, 1.5, 32)
    }
  }],
  tile: [1.2, (c) => {
    c.fillStyle = '#e4e6e4'
    c.fillRect(0, 0, 256, 256)
    speckles(c, 1200, ['#d9dcdb', '#eef0ee'], 2)
    c.fillStyle = '#a9afad'
    for (let p = 0; p < 256; p += 128) { c.fillRect(p, 0, 3, 256); c.fillRect(0, p, 256, 3) }
  }],
  grass: [3, (c) => {
    c.fillStyle = '#5f8f3e'
    c.fillRect(0, 0, 256, 256)
    speckles(c, 6000, ['#4f7d33', '#6fa04a', '#7fae55', '#557f38'], 3)
  }],
  paving: [1, (c) => {
    c.fillStyle = '#8f8b84'
    c.fillRect(0, 0, 256, 256)
    for (let row = 0; row < 4; row++) {
      for (let col = -1; col < 4; col++) {
        c.fillStyle = `hsl(35, 8%, ${62 + random() * 12}%)`
        c.fillRect(col * 85 + (row % 2) * 42 + 3, row * 64 + 3, 79, 58)
      }
    }
  }],
  roof: [1.2, (c) => {
    for (let row = 0; row < 8; row++) {
      for (let col = -1; col < 8; col++) {
        c.fillStyle = `hsl(12, 55%, ${34 + random() * 12}%)`
        c.fillRect(col * 32 + (row % 2) * 16, row * 32, 30, 32)
      }
      c.fillStyle = 'rgba(0, 0, 0, 0.35)'
      c.fillRect(0, row * 32 + 28, 256, 4)
    }
  }],
  // серые, чтобы их можно было покрасить в любой цвет
  tiles: [1.2, (c) => {
    for (let row = 0; row < 8; row++) {
      for (let col = -1; col < 8; col++) {
        c.fillStyle = `hsl(0, 0%, ${80 + random() * 20}%)`
        c.fillRect(col * 32 + (row % 2) * 16, row * 32, 30, 32)
      }
      c.fillStyle = 'rgba(0, 0, 0, 0.35)'
      c.fillRect(0, row * 32 + 28, 256, 4)
    }
  }],
  brick: [1, (c) => {
    c.fillStyle = '#d8d8d8'
    c.fillRect(0, 0, 256, 256)
    for (let row = 0; row < 8; row++) {
      for (let col = -1; col < 4; col++) {
        c.fillStyle = `hsl(0, 0%, ${78 + random() * 22}%)`
        c.fillRect(col * 64 + (row % 2) * 32 + 2, row * 32 + 2, 60, 28)
      }
    }
  }],
  // штукатурка: почти белая, красится в цвет дома
  plaster: [1.5, (c) => {
    c.fillStyle = '#f4f4f4'
    c.fillRect(0, 0, 256, 256)
    speckles(c, 5000, ['#e6e6e6', '#ffffff', '#ececec'], 2)
  }],
  water: [2.5, (c) => {
    c.fillStyle = '#2f9fc4'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 140; i++) {
      c.strokeStyle = 'rgba(220, 250, 255, 0.35)'
      c.beginPath()
      c.arc(random() * 256, random() * 256, 6 + random() * 18, 0.3, 1.9)
      c.stroke()
    }
  }]
}

const cache = {}

// Рисунок нужного вида для поверхности width × depth метров
export function texture(kind, width, depth) {
  const key = `${kind}-${width.toFixed(2)}-${depth.toFixed(2)}`
  if (!cache[key]) {
    const [size, draw] = kinds[kind]
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    seed = 7
    draw(canvas.getContext('2d'))
    const map = new THREE.CanvasTexture(canvas)
    map.wrapS = map.wrapT = THREE.RepeatWrapping
    map.repeat.set(width / size, depth / size)
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 8
    cache[key] = map
  }
  return cache[key]
}

// В ванной и на кухне плитка, в остальных комнатах деревянный пол
export function floorTexture(space) {
  const kind = ['Bathroom', 'Kitchen', 'Storage'].includes(space.kind) ? 'tile' : 'wood'
  return texture(kind, space.width, space.depth)
}
