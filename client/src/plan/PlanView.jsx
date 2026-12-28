import { Suspense, lazy, useRef, useState } from 'react'
import Plan2D from './Plan2D.jsx'
import PlotMap from './PlotMap.jsx'
import { downloadPlan } from './download.js'
import { floorsOf, saveFloors } from './floors.js'
import { openingsOf } from './geometry.js'
import { findStair } from './stairs.js'

// 3D загружается только когда нужно
const Plan3D = lazy(() => import('./Plan3D.jsx'))

export default function PlanView(props) {
  const { plan, plans = [plan], homeId } = props
  const [view, setView] = useState('2d')
  const [fullWalls, setFullWalls] = useState(false)
  const drawing = useRef(null)
  const [, setChanged] = useState(0)
  const [floor, setFloor] = useState(0)
  const floors = homeId ? floorsOf(homeId, plans, plan) : [plan]
  const two = floors.length > 1
  const stair = two ? findStair(floors[0], floors[1]) : null
  const level = two ? floor : 0

  function toggleSecond() {
    saveFloors(homeId, two ? [plan.id] : [plan.id, plan.id])
    setFloor(0)
    setChanged((n) => n + 1)
  }

  const hasPlot = plan.plotWidth > plan.width + 0.1 || plan.outdoor.length > 0

  return (
    <div className="stack">
      <div className="card canvas">
        <div className="row" style={{ marginBottom: 8 }}>
          <div className="tabs">
            <button className={view === '2d' ? 'on' : ''} onClick={() => setView('2d')}>2D план</button>
            <button className={view === '3d' ? 'on' : ''} onClick={() => setView('3d')}>3D вид</button>
          </div>
          {homeId && <button className="ghost small" onClick={toggleSecond}>{two ? '− Убрать 2 этаж' : '+ Построить 2 этаж'}</button>}
          {two && view === '2d' && [0, 1].map((n) => <button key={n} className={level === n ? 'small' : 'ghost small'} onClick={() => setFloor(n)}>{n + 1} этаж</button>)}
          <span className="spacer" />
          {view === '2d' && <button className="ghost small" onClick={() => downloadPlan(drawing.current.querySelector('svg'), 'plan.png')}>⇩ Скачать картинкой</button>}
          {view === '3d' && <label className="check"><input type="checkbox" checked={fullWalls} onChange={(e) => setFullWalls(e.target.checked)} />Стены целиком</label>}
          <span className="muted">{view === '2d' ? (props.onMove && level === 0 ? 'Перетаскивайте мебель мышью' : '') : 'Крутите мышью; щелчок по двери открывает и закрывает'}</span>
        </div>
        {two && !stair && <p className="notice">В этом плане не нашлось места для лестницы. Выберите другой вариант.</p>}
        {view === '2d'
          ? <div ref={drawing}>{level === 0
            ? <Plan2D {...props} stair={stair} />
            : <Plan2D plan={{ ...floors[1], openings: openingsOf(floors[1], 1) }} stair={stair} />}</div>
          : <div className="view3d"><Suspense fallback={<div className="center">Загрузка 3D…</div>}><Plan3D {...props} floors={floors} fullWalls={fullWalls} /></Suspense></div>}
      </div>
      {hasPlot && <div className="card"><h3 style={{ marginBottom: 10 }}>Участок {plan.plotWidth.toFixed(1)} × {plan.plotDepth.toFixed(1)} м</h3><PlotMap plan={plan} /></div>}
    </div>
  )
}
