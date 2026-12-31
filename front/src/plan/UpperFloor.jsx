import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { rooms } from '../labels.js'
import { useToast } from '../ui.jsx'
import { tr } from '../i18n/index.js'

const kinds = ['Bedroom', 'Kids', 'Guest', 'Office', 'Living', 'Kitchen', 'Bathroom', 'Storage', 'Gym']
export const defaultUpper = { Bedroom: 2, Bathroom: 1 }

// Строит 2 этаж (пустой список убирает) и расставляет там мебель. 1 этаж не меняется
export async function buildUpper(homeId, wish) {
  const plans = await api.setUpper(homeId, wish)
  for (const plan of plans.filter((p) => p.floor === 2)) await api.furnish(plan.id)
  window.dispatchEvent(new Event('myhome:changed'))
}

// Выбор комнат 2 этажа
export default function UpperFloor({ homeId, onClose }) {
  const toast = useToast()
  const [wish, setWish] = useState(null)
  const [exists, setExists] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.home(homeId).then((home) => {
      const built = Object.keys(home.upperRooms).length > 0
      setExists(built)
      setWish(built ? home.upperRooms : defaultUpper)
    }).catch((e) => toast(e.message, true))
  }, [homeId])

  if (!wish) return <p className="muted">Загрузка…</p>

  async function save(value) {
    if (exists && !window.confirm(tr('Мебель на 2 этаже будет расставлена заново. Продолжить?'))) return
    setBusy(true)
    try {
      await buildUpper(homeId, value)
      onClose?.()
    } catch (e) {
      toast(e.message, true)
    }
    setBusy(false)
  }

  const change = (kind, step) => setWish({ ...wish, [kind]: Math.min(10, Math.max(0, (wish[kind] || 0) + step)) })

  const total = kinds.reduce((sum, kind) => sum + (wish[kind] || 0), 0)

  return (
    <div className="upper-floor">
      <div>
        <h3>Какие комнаты будут на 2 этаже?</h3>
        <p className="muted">Нажимайте «+» и «−», потом кнопку внизу.</p>
      </div>
      <div className="upper-rooms">
        {kinds.map((kind) => (
          <div key={kind} className={wish[kind] ? 'upper-room on' : 'upper-room'}>
            <span>{rooms[kind]}</span>
            <div className="stepper">
              <button className="ghost small" aria-label="Меньше" disabled={!wish[kind]} onClick={() => change(kind, -1)}>−</button>
              <b>{wish[kind] || 0}</b>
              <button className="ghost small" aria-label="Больше" onClick={() => change(kind, 1)}>+</button>
            </div>
          </div>
        ))}
      </div>
      <div className="row">
        <button disabled={busy || !total} onClick={() => save(wish)}>{busy ? 'Строю…' : exists ? 'Перестроить 2 этаж' : 'Построить 2 этаж'}</button>
        {exists && <button className="danger" disabled={busy} onClick={() => save({})}>Убрать 2 этаж</button>}
        <span className="muted">Выбрано комнат: {total}</span>
      </div>
      <p className="muted">Лестница будет в коридоре. 2 этаж входит в цену.</p>
    </div>
  )
}
