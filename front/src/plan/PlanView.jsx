import { Suspense, lazy, useRef, useState } from 'react'
import { api } from '../api.js'
import { useToast } from '../ui.jsx'
import Plan2D from './Plan2D.jsx'
import PlotCard from './PlotCard.jsx'
import UpperFloor from './UpperFloor.jsx'
import { downloadPlan } from './download.js'
import { floorsOf } from './floors.js'
import { openingsOf } from './geometry.js'
import { findStair } from './stairs.js'

// 3D загружается только когда нужно
const Plan3D = lazy(() => import('./Plan3D.jsx'))

export default function PlanView(props) {
  const { plan, plans = [plan], homeId } = props
  const [view, setView] = useState('2d')
  const toast = useToast()

  async function undo() {
    try {
      await api.undo(plan.id)
      window.dispatchEvent(new Event('myhome:changed'))
    } catch (e) {
      toast(e.message, true)
    }
  }
  const [fullWalls, setFullWalls] = useState(false)
  const [night, setNight] = useState(false)
  const drawing = useRef(null)
  const [ownFloor, setOwnFloor] = useState(0)
  const [editing, setEditing] = useState(false)
  const floors = floorsOf(plans, plan)
  const two = floors.length > 1
  const stair = two ? findStair(floors[0], floors[1]) : null
  // страница может сама помнить этаж, чтобы панели справа меняли его
  const level = two ? props.floor ?? ownFloor : 0
  const setFloor = props.onFloor || setOwnFloor
  const land = plan.plotWidth > plan.width + 0.1

  const hasPlot = plan.plotWidth > plan.width + 0.1 || plan.outdoor.length > 0

  return (
    <div className="stack">
      <div className="card canvas">
        <div className="row" style={{ marginBottom: 8 }}>
          <div className="tabs">
            <button className={view === '2d' ? 'on' : ''} onClick={() => setView('2d')}>2D план</button>
            <button className={view === '3d' ? 'on' : ''} onClick={() => setView('3d')}>3D вид</button>
          </div>
          {homeId && land && <button className="ghost small" onClick={() => setEditing(!editing)}>{two ? '✎ Комнаты 2 этажа' : '+ Построить 2 этаж'}</button>}
          {two && view === '2d' && [0, 1].map((n) => <button key={n} className={level === n ? 'small' : 'ghost small'} onClick={() => setFloor(n)}>{n + 1} этаж</button>)}
          {homeId && <button className="ghost small" onClick={undo}>↶ Отменить</button>}
          <span className="spacer" />
          {view === '2d' && <button className="ghost small" onClick={() => downloadPlan(drawing.current.querySelector('svg'), 'plan.png')}>⇩ Скачать картинкой</button>}
          {view === '3d' && <label className="check"><input type="checkbox" checked={fullWalls} onChange={(e) => setFullWalls(e.target.checked)} />Стены целиком</label>}
          {view === '3d' && <button className="ghost small" onClick={() => setNight(!night)}>{night ? '🌙 Ночь' : '☀️ День'}</button>}
          <span className="muted">{view === '2d' ? (props.onMove ? 'Перетаскивайте мышью мебель, окна и двери' : '') : 'Тяните мебель, окна и двери мышью; пустое место крутит дом; щелчок открывает дверь'}</span>
        </div>
        {editing && <UpperFloor homeId={homeId} onClose={() => setEditing(false)} />}
        {two && !stair && <p className="notice">Для лестницы нужен широкий коридор. Нажмите «✎ Комнаты 2 этажа» и «Перестроить 2 этаж».</p>}
        {view === '2d'
          ? <div ref={drawing}>{level === 0
            ? <Plan2D {...props} stair={stair} />
            : <Plan2D {...props} plan={{ ...floors[1], openings: openingsOf(floors[1], 1) }} stair={stair} />}</div>
          : <div className={night ? 'view3d night' : 'view3d'}><Suspense fallback={<div className="center">Загрузка 3D…</div>}><Plan3D {...props} floors={floors} fullWalls={fullWalls} night={night} /></Suspense></div>}
      </div>
      {hasPlot && homeId && <PlotCard plan={plan} homeId={homeId} floors={floors.length} />}
    </div>
  )
}
