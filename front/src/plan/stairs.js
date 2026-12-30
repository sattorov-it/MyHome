// Лестница на 2 этаж: где она стоит и как по ней ходить. Размеры в метрах
import { T, WALL_HEIGHT, furnitureRect, isOn } from './geometry.js'

export const RISE = WALL_HEIGHT + 0.1 // высота от пола до пола
const WIDTH = 1
const LANDING = 0.7 // свободное место перед лестницей и после неё
const ROOMS = ['Living', 'Hall', 'Guest', 'Bedroom', 'Office', 'Kitchen', 'Kids']

export const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.d && a.y + a.d > b.y
export const inside = (r, x, y) => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.d

// перед дверью должно оставаться свободно
const doorZone = (o) => (o.horizontal
  ? { x: o.x - o.length / 2 - 0.1, y: o.y - 0.9, w: o.length + 0.2, d: 1.8 }
  : { x: o.x - 0.9, y: o.y - o.length / 2 - 0.1, w: 1.8, d: o.length + 0.2 })

// Ищем место у стены, где лестница не мешает дверям ни на одном этаже
export function findStair(lower, upper) {
  const doors = [...lower.openings, ...upper.openings].filter((o) => o.kind !== 'Window').map(doorZone)
  const windows = [...lower.openings, ...upper.openings].filter((o) => o.kind !== 'Door')
  const rooms = [...lower.spaces].filter((s) => ROOMS.includes(s.kind)).sort((a, b) => ROOMS.indexOf(a.kind) - ROOMS.indexOf(b.kind))
  const gap = T + 0.02
  let best = null

  for (const length of [3.2, 2.8, 2.4]) {
    for (const room of rooms) {
      for (const along of ['x', 'y']) {
        const long = (along === 'x' ? room.width : room.depth) - 2 * gap
        const short = (along === 'x' ? room.depth : room.width) - 2 * gap
        if (long < length + 2 * LANDING || short < WIDTH + 0.8) continue
        for (const side of [0, 1]) {
          for (let s = 0; s <= long - length - 2 * LANDING + 0.001; s += 0.1) {
            const a = (along === 'x' ? room.x : room.y) + gap + s + LANDING
            const b = (along === 'x' ? room.y : room.x) + gap + side * (short - WIDTH)
            const rect = along === 'x' ? { x: a, y: b, w: length, d: WIDTH } : { x: b, y: a, w: WIDTH, d: length }
            const zone = along === 'x' ? { x: a - LANDING, y: b, w: length + 2 * LANDING, d: WIDTH } : { x: b, y: a - LANDING, w: WIDTH, d: length + 2 * LANDING }
            if (doors.some((d) => overlaps(d, zone))) continue
            // весь проём должен быть внутри одной комнаты и на 2 этаже
            const fits = upper.spaces.some((u) => u.kind !== 'Corridor' && zone.x >= u.x && zone.y >= u.y && zone.x + zone.w <= u.x + u.width + 0.01 && zone.y + zone.d <= u.y + u.depth + 0.01)
            if (!fits) continue
            const dark = windows.filter((o) => overlaps(doorZone(o), rect)).length
            if (!best || dark < best.dark) best = { ...rect, along, zone, dark }
          }
        }
        if (best && best.dark === 0) return best
      }
    }
    if (best) return best
  }
  return null
}

// Насколько человек поднялся: 0 — низ лестницы, 1 — верх
export const stairT = (st, x, y) => (st.along === 'x' ? (x - st.x) / st.w : (y - st.y) / st.d)

// Перила: по бокам всегда, на 1 этаже закрыт верхний конец, на 2 этаже нижний
export function stairWalls(st, level) {
  const thin = 0.03
  const end = level === 0 ? 1 : 0
  if (st.along === 'x') {
    const x = st.x + end * st.w
    return [
      { x1: st.x, x2: st.x + st.w, y1: st.y - thin, y2: st.y + thin },
      { x1: st.x, x2: st.x + st.w, y1: st.y + st.d - thin, y2: st.y + st.d + thin },
      { x1: x - thin, x2: x + thin, y1: st.y, y2: st.y + st.d }
    ]
  }
  const y = st.y + end * st.d
  return [
    { x1: st.x - thin, x2: st.x + thin, y1: st.y, y2: st.y + st.d },
    { x1: st.x + st.w - thin, x2: st.x + st.w + thin, y1: st.y, y2: st.y + st.d },
    { x1: st.x, x2: st.x + st.w, y1: y - thin, y2: y + thin }
  ]
}

// Вырезаем в полу комнаты отверстие для лестницы
export function cutHole(room, hole) {
  const r = { x: room.x, y: room.y, w: room.width, d: room.depth }
  if (!hole || !overlaps(r, hole)) return [r]
  const x1 = Math.max(r.x, hole.x), x2 = Math.min(r.x + r.w, hole.x + hole.w)
  const y1 = Math.max(r.y, hole.y), y2 = Math.min(r.y + r.d, hole.y + hole.d)
  return [
    { x: r.x, y: r.y, w: x1 - r.x, d: r.d },
    { x: x2, y: r.y, w: r.x + r.w - x2, d: r.d },
    { x: x1, y: r.y, w: x2 - x1, d: y1 - r.y },
    { x: x1, y: y2, w: x2 - x1, d: r.y + r.d - y2 }
  ].filter((p) => p.w > 0.01 && p.d > 0.01)
}

// Мебель, которая стояла бы на лестнице, не показываем
export const clearOfStair = (stair, room) => room.products.filter((item) => !stair || !overlaps(furnitureRect(room, item), stair.zone))

// Комната, внутрь которой открывается дверь
export const doorRoom = (plan, o) => plan.spaces.find((s) => s.kind !== 'Corridor' && isOn(o, s))
