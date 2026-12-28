// Все размеры в метрах. y = 0 — передняя сторона дома (вход)
export const WALL_HEIGHT = 2.8

export const roomColors = {
  Hall: '#eee8dc', Living: '#eadbc0', Kitchen: '#dbe6df', Bedroom: '#e5dff0', Kids: '#f8e3cf',
  Guest: '#e8e4d2', Office: '#dbe3ec', Bathroom: '#d3e9f0', Storage: '#e2e0dc', Corridor: '#f2f0ea'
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
