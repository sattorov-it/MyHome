// Ҳамаи андозаҳо бо метр. y = 0 — тарафи пеши хона (даромадгоҳ)
export const WALL_HEIGHT = 2.8

export const roomColors = {
  Hall: '#eee8dc', Living: '#eadbc0', Kitchen: '#dbe6df', Bedroom: '#e5dff0', Kids: '#f8e3cf',
  Guest: '#e8e4d2', Office: '#dbe3ec', Bathroom: '#d3e9f0', Storage: '#e2e0dc', Corridor: '#f2f0ea'
}

// Мебел нисбат ба кунҷи хона меистад: x, y маркази он аст
export function furnitureRect(space, item) {
  const turned = item.rotation === 90 || item.rotation === 270
  const w = turned ? item.depth : item.width
  const d = turned ? item.width : item.depth
  return { x: space.x + item.x - w / 2, y: space.y + item.y - d / 2, w, d }
}
