import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { Card, Field } from '../ui.jsx'

// Настройки выбранной комнаты: название, материал, цвет и перенос стены
export default function RoomPanel({ plan, room, materials, run }) {
  const [name, setName] = useState('')
  const [shift, setShift] = useState(0.3)
  const [area, setArea] = useState('')
  useEffect(() => { setName(room?.name || '') }, [room?.id, room?.name])
  useEffect(() => { setArea(room ? Math.round(room.width * room.depth * 10) / 10 : '') }, [room?.id, room?.width])

  if (!room) return <Card title="Комната"><p className="muted">Нажмите на комнату на плане</p></Card>

  const finish = (dto) => run(() => api.finishSpace(plan.id, room.id, { floorId: null, wallId: null, wallColor: null, ...dto }))
  const select = (surface, current, key) => (
    <select value={materials.find((m) => m.surface === surface && m.name === current)?.id || ''} onChange={(e) => e.target.value && finish({ [key]: Number(e.target.value) })}>
      <option value="">—</option>
      {materials.filter((m) => m.surface === surface).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
    </select>
  )

  return (
    <Card title={room.name} extra={<span className="muted">{room.width} × {room.depth} м · солнце {room.sunHours} ч</span>}>
      <Field label="Название">
        <div className="row">
          <input className="grow" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
          <button className="ghost" disabled={!name.trim() || name === room.name} onClick={() => run(() => api.renameSpace(plan.id, room.id, name))}>Сохранить</button>
        </div>
      </Field>
      <Field label="Пол">{select('Floor', room.floor, 'floorId')}</Field>
      <Field label="Материал стен">{select('Wall', room.wall, 'wallId')}</Field>
      <Field label="Цвет стен"><input type="color" key={room.id + room.wallColor} defaultValue={room.wallColor} onBlur={(e) => e.target.value !== room.wallColor && finish({ wallColor: e.target.value })} /></Field>
      {room.kind !== 'Corridor' && (
        <Field label="Площадь комнаты (м²)">
          <form className="row" onSubmit={(e) => { e.preventDefault(); run(() => api.resizeRoom(plan.id, { spaceId: room.id, areaM2: Number(area) })) }}>
            <input className="grow" type="number" step="0.1" min="1" max="1000" required value={area} onChange={(e) => setArea(e.target.value)} />
            <button>Изменить</button>
          </form>
        </Field>
      )}
      {room.kind !== 'Corridor' && (
        <Field label="Сдвинуть правую стену (м)">
          <div className="row">
            <input className="grow" type="number" step="0.1" min="0.1" max="5" value={shift} onChange={(e) => setShift(e.target.value)} />
            <button className="ghost" onClick={() => run(() => api.moveWall(plan.id, { leftSpaceId: room.id, shiftM: -Number(shift) }))}>← Влево</button>
            <button className="ghost" onClick={() => run(() => api.moveWall(plan.id, { leftSpaceId: room.id, shiftM: Number(shift) }))}>Вправо →</button>
          </div>
        </Field>
      )}
    </Card>
  )
}
