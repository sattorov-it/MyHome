import { useState } from 'react'
import { Card } from '../ui.jsx'
import Plan2D from './Plan2D.jsx'
import Plan3D from './Plan3D.jsx'
import { openingsOf } from './geometry.js'
import { findStair } from './stairs.js'
import { MAX_FLOORS, loadFloors, saveFloors } from './floors.js'

// Этажи дома: для каждого этажа выбирается свой вариант плана
export default function MultiFloor({ homeId, plans }) {
  const [saved, setSaved] = useState(() => loadFloors(homeId))
  const [current, setCurrent] = useState(0)
  const [view, setView] = useState('2d')

  if (plans.length === 0) return <Card>Сначала создай планировку дома.</Card>

  const find = (id) => plans.find((p) => p.id === id) || plans[0]
  const floors = (saved.length ? saved : [plans[0].id]).map(find)
  const index = Math.min(current, floors.length - 1)

  function save(ids) {
    setSaved(ids)
    saveFloors(homeId, ids)
  }
  const ids = floors.map((p) => p.id)
  const stair = floors.length > 1 ? findStair(floors[0], floors[1]) : null

  function addFloor() {
    save([...ids, plans[floors.length % plans.length].id])
    setCurrent(floors.length)
  }

  return (
    <Card title="Этажи">
      <p className="muted">Добавь 2 этаж и выбери план для каждого этажа. Подняться по лестнице можно в «Прогулке по дому». Этажи сохраняются только в этом браузере, в цену они не входят.</p>
      <div className="row" style={{ marginTop: 12 }}>
        {floors.map((p, i) => <button key={i} className={i === index ? '' : 'ghost'} onClick={() => setCurrent(i)}>Этаж {i + 1}</button>)}
        {floors.length < MAX_FLOORS && <button className="ghost" onClick={addFloor}>+ Добавить этаж</button>}
        {floors.length > 1 && <button className="danger" onClick={() => save(ids.slice(0, -1))}>Убрать верхний этаж</button>}
      </div>
      <label className="field" style={{ marginTop: 12 }}>
        <span>План этажа {index + 1}</span>
        <select value={ids[index]} onChange={(e) => save(ids.map((id, i) => (i === index ? Number(e.target.value) : id)))}>
          {plans.map((p) => <option key={p.id} value={p.id}>Вариант {p.number}</option>)}
        </select>
      </label>
      <div className="tabs" style={{ marginBottom: 12 }}>
        <button className={view === '2d' ? 'on' : ''} onClick={() => setView('2d')}>План этажа {index + 1}</button>
        <button className={view === '3d' ? 'on' : ''} onClick={() => setView('3d')}>Весь дом в 3D</button>
      </div>
      {view === '2d'
        ? <div className="canvas"><Plan2D plan={{ ...floors[index], openings: openingsOf(floors[index], index) }} stair={stair} /></div>
        : <div className="view3d"><Plan3D plan={floors[0]} floors={floors} /></div>}
    </Card>
  )
}
