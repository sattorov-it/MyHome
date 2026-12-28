// Этажи проекта: какой вариант плана стоит на каждом этаже. Хранится в браузере
export const MAX_FLOORS = 2

export function loadFloors(homeId) {
  try { return (JSON.parse(localStorage.getItem('floors-' + homeId)) || []).slice(0, MAX_FLOORS) } catch { return [] }
}

export function saveFloors(homeId, ids) {
  try { localStorage.setItem('floors-' + homeId, JSON.stringify(ids)) } catch { /* браузер не даёт сохранить */ }
}

// 1 этаж — открытый сейчас план, выше — то, что выбрано для 2 этажа
export function floorsOf(homeId, plans, plan) {
  const upper = loadFloors(homeId).slice(1).map((id) => plans.find((p) => p.id === id) || plan)
  return [plan, ...upper]
}
