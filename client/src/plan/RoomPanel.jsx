import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { Card, Field } from '../ui.jsx'

// Танзими хонаи интихобшуда: ном, мавод, ранг ва кӯчондани девор
export default function RoomPanel({ plan, room, materials, run }) {
  const [name, setName] = useState('')
  const [shift, setShift] = useState(0.3)
  useEffect(() => { setName(room?.name || '') }, [room?.id, room?.name])

  if (!room) return <Card title="Хона"><p className="muted">Дар план хонаеро пахш кунед</p></Card>

  const finish = (dto) => run(() => api.finishSpace(plan.id, room.id, { floorId: null, wallId: null, wallColor: null, ...dto }))
  const select = (surface, current, key) => (
    <select value={materials.find((m) => m.surface === surface && m.name === current)?.id || ''} onChange={(e) => e.target.value && finish({ [key]: Number(e.target.value) })}>
      <option value="">—</option>
      {materials.filter((m) => m.surface === surface).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
    </select>
  )

  return (
    <Card title={room.name} extra={<span className="muted">{room.width} × {room.depth} м · офтоб {room.sunHours} соат</span>}>
      <Field label="Ном">
        <div className="row">
          <input className="grow" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
          <button className="ghost" disabled={!name.trim() || name === room.name} onClick={() => run(() => api.renameSpace(plan.id, room.id, name))}>Сабт</button>
        </div>
      </Field>
      <Field label="Фарш">{select('Floor', room.floor, 'floorId')}</Field>
      <Field label="Маводи девор">{select('Wall', room.wall, 'wallId')}</Field>
      <Field label="Ранги девор"><input type="color" key={room.id + room.wallColor} defaultValue={room.wallColor} onBlur={(e) => e.target.value !== room.wallColor && finish({ wallColor: e.target.value })} /></Field>
      {room.kind !== 'Corridor' && (
        <Field label="Девори рости хонаро кӯчондан (м)">
          <div className="row">
            <input className="grow" type="number" step="0.1" min="0.1" max="5" value={shift} onChange={(e) => setShift(e.target.value)} />
            <button className="ghost" onClick={() => run(() => api.moveWall(plan.id, { leftSpaceId: room.id, shiftM: -Number(shift) }))}>← Чап</button>
            <button className="ghost" onClick={() => run(() => api.moveWall(plan.id, { leftSpaceId: room.id, shiftM: Number(shift) }))}>Рост →</button>
          </div>
        </Field>
      )}
    </Card>
  )
}
