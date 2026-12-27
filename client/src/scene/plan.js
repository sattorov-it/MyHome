// Все размеры в метрах. y = 0 — передняя сторона дома (вход)
export const HEIGHT = 2.8
export const THICK = 0.08
const holes = { Window: [0.9, 2.3], Door: [0, 2.1], Entrance: [0, 2.2] } // низ и верх проёма

// Прямоугольник мебели в координатах плана (x, y мебели — её центр внутри комнаты)
export function itemRect(space, item) {
  const turned = item.rotation === 90 || item.rotation === 270
  const w = turned ? item.depth : item.width
  const d = turned ? item.width : item.depth
  return { x: space.x + item.x - w / 2, y: space.y + item.y - d / 2, w, d }
}

// Куски всех стен комнаты с проёмами для дверей и окон, уже в координатах 3D
export function wallBoxes(plan, space) {
  const sides = [
    [true, space.y, THICK / 2], [true, space.y + space.depth, -THICK / 2],
    [false, space.x, THICK / 2], [false, space.x + space.width, -THICK / 2]
  ]
  const boxes = []
  for (const [horizontal, line, inward] of sides) {
    const from = horizontal ? space.x : space.y
    const to = from + (horizontal ? space.width : space.depth)
    const add = (a, b, low, high) => {
      const middle = (a + b) / 2
      const x = horizontal ? middle : line + inward
      const y = horizontal ? line + inward : middle
      boxes.push({ x: x - plan.width / 2, z: plan.depth / 2 - y, w: horizontal ? b - a : THICK, d: horizontal ? THICK : b - a, low, high })
    }
    const cuts = plan.openings
      .filter((o) => o.horizontal === horizontal && Math.abs((horizontal ? o.y : o.x) - line) < 0.03)
      .map((o) => {
        const c = horizontal ? o.x : o.y
        return { a: Math.max(from, c - o.length / 2), b: Math.min(to, c + o.length / 2), kind: o.kind }
      })
      .filter((c) => c.b - c.a > 0.05)
      .sort((a, b) => a.a - b.a)

    let start = from
    for (const cut of cuts) {
      if (cut.a > start) add(start, cut.a, 0, HEIGHT)
      const [low, high] = holes[cut.kind]
      if (low > 0) add(cut.a, cut.b, 0, low)
      add(cut.a, cut.b, high, HEIGHT)
      start = cut.b
    }
    if (to > start) add(start, to, 0, HEIGHT)
  }
  return boxes
}
