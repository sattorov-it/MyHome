import { Suspense, lazy, useRef, useState } from 'react'
import Plan2D from './Plan2D.jsx'
import PlotMap from './PlotMap.jsx'
import { downloadPlan } from './download.js'

// 3D загружается только когда нужно
const Plan3D = lazy(() => import('./Plan3D.jsx'))

export default function PlanView(props) {
  const { plan } = props
  const [view, setView] = useState('2d')
  const [fullWalls, setFullWalls] = useState(false)
  const drawing = useRef(null)
  const hasPlot = plan.plotWidth > plan.width + 0.1 || plan.outdoor.length > 0

  return (
    <div className="stack">
      <div className="card canvas">
        <div className="row" style={{ marginBottom: 8 }}>
          <div className="tabs">
            <button className={view === '2d' ? 'on' : ''} onClick={() => setView('2d')}>2D план</button>
            <button className={view === '3d' ? 'on' : ''} onClick={() => setView('3d')}>3D вид</button>
          </div>
          <span className="spacer" />
          {view === '2d' && <button className="ghost small" onClick={() => downloadPlan(drawing.current.querySelector('svg'), 'plan.png')}>⇩ Скачать картинкой</button>}
          {view === '3d' && <label className="check"><input type="checkbox" checked={fullWalls} onChange={(e) => setFullWalls(e.target.checked)} />Стены целиком</label>}
          <span className="muted">{view === '2d' ? (props.onMove ? 'Перетаскивайте мебель мышью' : '') : 'Крутите мышью, колесом приближайте'}</span>
        </div>
        {view === '2d'
          ? <div ref={drawing}><Plan2D {...props} /></div>
          : <div className="view3d"><Suspense fallback={<div className="center">Загрузка 3D…</div>}><Plan3D {...props} fullWalls={fullWalls} /></Suspense></div>}
      </div>
      {hasPlot && <div className="card"><h3 style={{ marginBottom: 10 }}>Участок {plan.plotWidth.toFixed(1)} × {plan.plotDepth.toFixed(1)} м</h3><PlotMap plan={plan} /></div>}
    </div>
  )
}
