// Лестница на 2 этаж: где она стоит и как по ней ходить. Размеры в метрах
import { WALL_HEIGHT, furnitureRect, isOn } from './geometry.js'

export const RISE = WALL_HEIGHT + 0.1 // высота от пола до пола
const WIDTH = 1
const LANDING = 0.7 // свободное место перед лестницей и после неё
const CORRIDOR = 2.6 // такой ширины коридор нужен для лестницы

export const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.d && a.y + a.d > b.y
export const inside = (r, x, y) => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.d

// Лестница всегда стоит посередине коридора (те же правила, что в StairFinder.cs)
export function findStair(lower, upper) {
  const a = lower.spaces.find((s) => s.kind === 'Corridor')
  const b = upper.spaces.find((s) => s.kind === 'Corridor')
  if (!a || !b) return null
  const front = Math.max(a.y, b.y)
  const back = Math.min(a.y + a.depth, b.y + b.depth)
  const length = Math.min(3.2, a.width - 2 * LANDING)
  if (back - front < CORRIDOR - 0.01 || length < 2.4) return null
  const rect = { x: a.x + (a.width - length) / 2, y: (front + back - WIDTH) / 2, w: length, d: WIDTH }
  return { ...rect, along: 'x', zone: { ...rect, x: rect.x - LANDING, w: length + 2 * LANDING } }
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
