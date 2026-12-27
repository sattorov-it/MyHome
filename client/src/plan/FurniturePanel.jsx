import { useState } from 'react'
import { api } from '../api.js'
import { money } from '../labels.js'
import { Card, Field } from '../ui.jsx'

export default function FurniturePanel({ plan, room, item, catalog, run }) {
  const [productId, setProductId] = useState('')

  const move = (changes) => run(() => api.moveFurniture(plan.id, item.id, { x: item.x, y: item.y, rotation: item.rotation, color: null, ...changes }))
  const step = (dx, dy) => move({ x: Math.round((item.x + dx) * 100) / 100, y: Math.round((item.y + dy) * 100) / 100 })

  return (
    <Card title="Мебел">
      <button className="wide" onClick={() => window.confirm('Мебели ҳозира иваз мешавад. Давом диҳем?') && run(() => api.furnish(plan.id))}>✨ Худкор ҷойгир кардан</button>

      <div style={{ marginTop: 14 }}>
        <Field label={room ? `Илова ба «${room.name}»` : 'Аввал хонаро интихоб кунед'}>
          <div className="row">
            <select className="grow" style={{ flex: 1, width: 'auto', minWidth: 0 }} value={productId} onChange={(e) => setProductId(e.target.value)}>
              <option value="">Мебелро интихоб кунед</option>
              {catalog.map((p) => <option key={p.id} value={p.id}>{p.name} — {money(p.price)}</option>)}
            </select>
            <button disabled={!room || !productId} onClick={() => run(() => api.addFurniture(plan.id, { spaceId: room.id, productId: Number(productId), x: null, y: null, rotation: 0, color: null }))}>+</button>
          </div>
        </Field>
      </div>

      {item && (
        <div className="stack" style={{ gap: 8 }}>
          <b>{item.name}</b>
          <div className="row">
            <button className="ghost small" aria-label="Ба чап" onClick={() => step(-0.1, 0)}>←</button>
            <button className="ghost small" aria-label="Ба боло" onClick={() => step(0, 0.1)}>↑</button>
            <button className="ghost small" aria-label="Ба поён" onClick={() => step(0, -0.1)}>↓</button>
            <button className="ghost small" aria-label="Ба рост" onClick={() => step(0.1, 0)}>→</button>
            <button className="ghost small" onClick={() => move({ rotation: (item.rotation + 90) % 360 })}>↻ 90°</button>
            <button className="danger small" onClick={() => run(() => api.removeFurniture(plan.id, item.id))}>Нест</button>
          </div>
          <Field label="Ранг"><input type="color" key={item.id + item.color} defaultValue={item.color} onBlur={(e) => e.target.value !== item.color && move({ color: e.target.value })} /></Field>
        </div>
      )}
    </Card>
  )
}
