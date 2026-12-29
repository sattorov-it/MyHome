// Этажи проекта. 2 этаж хранится в базе: это план с тем же номером и floor = 2
export const groundOf = (plans) => plans.filter((p) => p.floor !== 2)
export const upperOf = (plans, plan) => plans.find((p) => p.floor === 2 && p.number === plan?.number)

// [1 этаж] или [1 этаж, 2 этаж]
export function floorsOf(plans, plan) {
  const upper = upperOf(plans, plan)
  return upper ? [plan, upper] : [plan]
}
