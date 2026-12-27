import { Suspense, lazy, useState } from 'react'
import Plan2D from './Plan2D.jsx'
import PlotMap from './PlotMap.jsx'

// 3D танҳо вақте бор мешавад, ки лозим шавад
const Plan3D = lazy(() => import('./Plan3D.jsx'))

export default function PlanView(props) {
  const { plan } = props
  const [view, setView] = useState('2d')
  const [fullWalls, setFullWalls] = useState(false)
  const hasPlot = plan.plotWidth > plan.width + 0.1 || plan.outdoor.length > 0

  return (
    <div className="stack">
      <div className="card canvas">
        <div className="row" style={{ marginBottom: 8 }}>
          <div className="tabs">
            <button className={view === '2d' ? 'on' : ''} onClick={() => setView('2d')}>2D план</button>
            <button className={view === '3d' ? 'on' : ''} onClick={() => setView('3d')}>3D намуд</button>
          </div>
          <span className="spacer" />
          {view === '3d' && <label className="check"><input type="checkbox" checked={fullWalls} onChange={(e) => setFullWalls(e.target.checked)} />Деворҳои пурра</label>}
          <span className="muted">{view === '2d' ? (props.onMove ? 'Мебелро бо муш кашед' : '') : 'Бо муш гардонед, бо чарх калон кунед'}</span>
        </div>
        {view === '2d'
          ? <Plan2D {...props} />
          : <div className="view3d"><Suspense fallback={<div className="center">3D бор мешавад…</div>}><Plan3D {...props} fullWalls={fullWalls} /></Suspense></div>}
      </div>
      {hasPlot && <div className="card"><h3 style={{ marginBottom: 10 }}>Замин {plan.plotWidth.toFixed(1)} × {plan.plotDepth.toFixed(1)} м</h3><PlotMap plan={plan} /></div>}
    </div>
  )
}
