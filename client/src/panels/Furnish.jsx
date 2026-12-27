import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { fixed, money } from '../text.js'
import { Field, useToast } from '../ui.jsx'

// Вся мебель каталога, страница за страницей
async function loadCatalog() {
  const all = []
  for (let page = 1; ; page++) {
    const result = await api.products({ page, pageSize: 100 })
    all.push(...result.data)
    if (page >= result.totalPages) return all
  }
}

export default function Furnish({ plan, room, item, run }) {
  const toast = useToast()
  const [catalog, setCatalog] = useState([])
  const [productId, setProductId] = useState('')
  useEffect(() => { loadCatalog().then(setCatalog).catch((e) => toast(e.message, true)) }, [])

  const move = (changes) => run(() => api.moveItem(plan.id, item.id, { x: item.x, y: item.y, rotation: item.rotation, color: null, ...changes }))
  const step = (dx, dy) => move({ x: fixed(item.x + dx), y: fixed(item.y + dy) })
  const add = () => run(() => api.addItem(plan.id, { spaceId: room.id, productId: Number(productId), x: null, y: null, rotation: 0, color: null }))

  return (
    <div>
      <button className="big" onClick={() => window.confirm('Текущая мебель заменится. Продолжить?') && run(() => api.furnish(plan.id))}>✦ Расставить автоматически</button>
      <Field label={room ? `Добавить в «${room.name}»` : 'Сначала выберите комнату'}>
        <div className="row">
          <select className="grow" value={productId} onChange={(e) => setProductId(e.target.value)}>
            <option value="">Выберите мебель</option>
            {catalog.map((p) => <option key={p.id} value={p.id}>{p.name} — {money(p.price)}</option>)}
          </select>
          <button aria-label="Добавить мебель" disabled={!room || !productId} onClick={add}>+</button>
        </div>
      </Field>

      {!item && <p className="hint">Нажмите на мебель, чтобы двигать её. На 2D-плане её можно перетаскивать мышью.</p>}
      {item && <div className="note">
        <b>{item.name}</b>
        <div className="row">
          <button className="soft small" aria-label="Влево" onClick={() => step(-0.1, 0)}>←</button>
          <button className="soft small" aria-label="Вверх" onClick={() => step(0, 0.1)}>↑</button>
          <button className="soft small" aria-label="Вниз" onClick={() => step(0, -0.1)}>↓</button>
          <button className="soft small" aria-label="Вправо" onClick={() => step(0.1, 0)}>→</button>
          <button className="soft small" onClick={() => move({ rotation: (item.rotation + 90) % 360 })}>↻ 90°</button>
          <button className="danger small" onClick={() => run(() => api.removeItem(plan.id, item.id))}>Убрать</button>
        </div>
        <Field label="Цвет"><input type="color" key={item.id + item.color} defaultValue={item.color} onBlur={(e) => e.target.value !== item.color && move({ color: e.target.value })} /></Field>
      </div>}
    </div>
  )
}
