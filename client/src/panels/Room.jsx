import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { Field, useToast } from '../ui.jsx'

export default function Room({ plan, room, run }) {
  const toast = useToast()
  const [materials, setMaterials] = useState([])
  const [name, setName] = useState('')
  const [shift, setShift] = useState(0.3)
  useEffect(() => { api.materials().then(setMaterials).catch((e) => toast(e.message, true)) }, [])
  useEffect(() => { setName(room?.name || '') }, [room?.id, room?.name])

  if (!room) return <p className="hint">Нажмите на комнату на плане, чтобы изменить её.</p>

  const finish = (dto) => run(() => api.finish(plan.id, room.id, { floorId: null, wallId: null, wallColor: null, ...dto }))
  const material = (surface, current, key) => (
    <select value={materials.find((m) => m.surface === surface && m.name === current)?.id || ''} onChange={(e) => e.target.value && finish({ [key]: Number(e.target.value) })}>
      <option value="">—</option>
      {materials.filter((m) => m.surface === surface).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
    </select>
  )
  const wall = (value) => run(() => api.moveWall(plan.id, { leftSpaceId: room.id, shiftM: value }))

  return (
    <div>
      <h3>{room.name}</h3>
      <p className="muted">{room.width} × {room.depth} м · {room.area.toFixed(1)} м² · солнце {room.sunHours} ч</p>
      <Field label="Название">
        <div className="row">
          <input className="grow" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
          <button className="soft" disabled={!name.trim() || name === room.name} onClick={() => run(() => api.rename(plan.id, room.id, name))}>OK</button>
        </div>
      </Field>
      <Field label="Материал пола">{material('Floor', room.floor, 'floorId')}</Field>
      <Field label="Материал стен">{material('Wall', room.wall, 'wallId')}</Field>
      <Field label="Цвет стен"><input type="color" key={room.id + room.wallColor} defaultValue={room.wallColor} onBlur={(e) => e.target.value !== room.wallColor && finish({ wallColor: e.target.value })} /></Field>
      {room.kind !== 'Corridor' && (
        <Field label="Сдвинуть правую стену, м">
          <div className="row">
            <input className="grow" type="number" step="0.1" min="0.1" max="5" value={shift} onChange={(e) => setShift(e.target.value)} />
            <button className="soft" onClick={() => wall(-Number(shift))}>← Влево</button>
            <button className="soft" onClick={() => wall(Number(shift))}>Вправо →</button>
          </div>
        </Field>
      )}
    </div>
  )
}
