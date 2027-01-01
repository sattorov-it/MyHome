// Все размеры в метрах. y = 0 — передняя сторона дома (вход)
export const WALL_HEIGHT = 2.8

export const roomColors = {
  Hall: '#eee8dc', Living: '#eadbc0', Kitchen: '#dbe6df', Bedroom: '#e5dff0', Kids: '#f8e3cf',
  Guest: '#e8e4d2', Office: '#dbe3ec', Bathroom: '#d3e9f0', Storage: '#e2e0dc', Corridor: '#f2f0ea', Gym: '#dfe8d8'
}

// Мебель стоит относительно угла комнаты: x, y — её центр
export function furnitureRect(space, item) {
  const turned = item.rotation === 90 || item.rotation === 270
  const w = turned ? item.depth : item.width
  const d = turned ? item.width : item.depth
  return { x: space.x + item.x - w / 2, y: space.y + item.y - d / 2, w, d }
}

// Дверь или окно на стене этой комнаты
export function isOn(o, s) {
  if (o.horizontal) return o.x > s.x && o.x < s.x + s.width && (Math.abs(s.y - o.y) < 0.05 || Math.abs(s.y + s.depth - o.y) < 0.05)
  return o.y > s.y && o.y < s.y + s.depth && (Math.abs(s.x - o.x) < 0.05 || Math.abs(s.x + s.width - o.x) < 0.05)
}

// Выше первого этажа входной двери нет, вместо неё окно
export function openingsOf(floor, level) {
  if (level === 0) return floor.openings
  return floor.openings.map((o) => (o.kind === 'Entrance' ? { ...o, kind: 'Window' } : o))
}

export const T = 0.08 // толщина стены
export const holes = { Window: [0.9, 2.3], Door: [0, 2.1], Entrance: [0, 2.2], Arch: [0, 2.5] }

// держим центр мебели так, чтобы она не выходила за края (margin — толщина стены)
function keep(value, size, room, margin) {
  // округляем внутрь комнаты, иначе сервер скажет «выходит за пределы»
  const low = Math.ceil((size / 2 + margin) * 100 - 1e-6) / 100
  const high = Math.floor((room - size / 2 - margin) * 100 + 1e-6) / 100
  return Math.min(Math.max(Math.round(value * 100) / 100, low), Math.max(low, high))
}

function placeIn(space, item, x, y, margin) {
  const turned = item.rotation === 90 || item.rotation === 270
  return { x: keep(x, turned ? item.depth : item.width, space.width, margin), y: keep(y, turned ? item.width : item.depth, space.depth, margin) }
}

// В 3D мебель не должна заезжать в стену
export const offWall = (space, item) => placeIn(space, item, item.x, item.y, T)

// Куда поставить мебель, которую перетащили на dx, dy (можно и в другую комнату)
export function dropPlace(floor, space, item, dx, dy) {
  const x = space.x + item.x + dx
  const y = space.y + item.y + dy
  const target = floor.spaces.find((s) => s.kind !== 'Corridor' && x >= s.x && x <= s.x + s.width && y >= s.y && y <= s.y + s.depth) || space
  return { spaceId: target.id, ...placeIn(target, item, x - target.x, y - target.y, 0) }
}

// Одна стена с проёмами для дверей и окон
export function wallParts(space, side, openings) {
  const horizontal = side === 'front' || side === 'back'
  const line = { front: space.y, back: space.y + space.depth, left: space.x, right: space.x + space.width }[side]
  const from = horizontal ? space.x : space.y
  const to = from + (horizontal ? space.width : space.depth)

  const cuts = openings
    .filter((o) => o.horizontal === horizontal && Math.abs((horizontal ? o.y : o.x) - line) < 0.03)
    .map((o) => {
      const center = horizontal ? o.x : o.y
      return { a: Math.max(from, center - o.length / 2), b: Math.min(to, center + o.length / 2), kind: o.kind }
    })
    .filter((c) => c.b - c.a > 0.05)
    .sort((x, y) => x.a - y.a)

  const parts = []
  let start = from
  for (const cut of cuts) {
    if (cut.a > start) parts.push({ a: start, b: cut.a, low: 0, high: WALL_HEIGHT })
    const [low, high] = holes[cut.kind]
    if (low > 0) parts.push({ a: cut.a, b: cut.b, low: 0, high: low })
    parts.push({ a: cut.a, b: cut.b, low: high, high: WALL_HEIGHT })
    start = cut.b
  }
  if (to > start) parts.push({ a: start, b: to, low: 0, high: WALL_HEIGHT })

  // Стена чуть сдвинута внутрь, чтобы у каждой комнаты был свой цвет
  const inside = side === 'front' || side === 'left' ? line + T / 2 : line - T / 2
  return parts.map((p) => ({ ...p, horizontal, inside }))
}

// Все куски стен, которые мешают идти (то, что ниже роста человека)
export function solidWalls(plan) {
  return plan.spaces.flatMap((s) => ['front', 'back', 'left', 'right']
    .flatMap((side) => wallParts(s, side, plan.openings))
    .filter((p) => p.low < 1.6)
    .map((p) => (p.horizontal
      ? { x1: p.a, x2: p.b, y1: p.inside - T / 2, y2: p.inside + T / 2 }
      : { x1: p.inside - T / 2, x2: p.inside + T / 2, y1: p.a, y2: p.b })))
}

// Можно ли человеку стоять в точке (x, y)
export function canStand(walls, x, y) {
  const body = 0.2
  return !walls.some((w) => x > w.x1 - body && x < w.x2 + body && y > w.y1 - body && y < w.y2 + body)
}

// Ближайшее к точке (x, y) место на стене для окна или двери (те же правила в OpeningMover.cs)
export function snapOpening(floor, o, x, y) {
  const width = Math.max(...floor.spaces.map((s) => s.x + s.width))
  const depth = Math.max(...floor.spaces.map((s) => s.y + s.depth))
  let best = null
  for (const s of floor.spaces) {
    if (s.kind === 'Corridor' && o.kind !== 'Window') continue
    for (const [horizontal, line] of [[true, s.y], [true, s.y + s.depth], [false, s.x], [false, s.x + s.width]]) {
      const outer = Math.abs(line) < 0.02 || Math.abs(line - (horizontal ? depth : width)) < 0.02
      if (o.kind === 'Window' && !outer) continue
      if (o.kind === 'Door' && outer) continue
      if (o.kind === 'Entrance' && !(horizontal && Math.abs(line) < 0.02)) continue
      const from = horizontal ? s.x : s.y
      const to = from + (horizontal ? s.width : s.depth)
      if (to - from < o.length + 0.1) continue
      const center = Math.min(Math.max(horizontal ? x : y, from + o.length / 2 + 0.05), to - o.length / 2 - 0.05)
      const place = horizontal ? { x: center, y: line } : { x: line, y: center }
      const far = Math.hypot(place.x - x, place.y - y)
      if (!best || far < best.far) best = { ...o, ...place, horizontal, far }
    }
  }
  return best || o
}
