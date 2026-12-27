import { lazy, Suspense, useState } from 'react'
import { Segments } from '../ui.jsx'
import Blueprint from './Blueprint.jsx'
import Plot from './Plot.jsx'

// 3D загружается только когда нужно
const Model = lazy(() => import('./Model.jsx'))
const Walk = lazy(() => import('./Walk.jsx'))

const hints = {
  plan: 'Нажмите на комнату. Мебель перетаскивается мышью',
  model: 'Крутите мышью, колесом приближайте',
  walk: 'W A S D или стрелки — идти, мышью с нажатой кнопкой — смотреть',
  plot: 'Участок сверху'
}

export default function Viewer(props) {
  const [view, setView] = useState('plan')
  const [full, setFull] = useState(false)
  const [evening, setEvening] = useState(false)
  const { plan } = props
  const options = { plan: '2D план', model: '3D модель', walk: 'Прогулка' }
  if (plan.plotWidth > 0) options.plot = 'Участок'

  return (
    <div className="viewer">
      <div className="row between">
        <Segments value={view} onChange={setView} options={options} />
        {view === 'model' && <div className="row">
          <label className={full ? 'chip on' : 'chip'}><input type="checkbox" checked={full} onChange={(e) => setFull(e.target.checked)} />Стены целиком</label>
          <label className={evening ? 'chip on' : 'chip'}><input type="checkbox" checked={evening} onChange={(e) => setEvening(e.target.checked)} />Вечер</label>
        </div>}
      </div>
      <div className={`stage3d ${view}`}>
        <Suspense fallback={<div className="empty">Загрузка 3D…</div>}>
          {view === 'plan' && <Blueprint {...props} />}
          {view === 'model' && <Model {...props} full={full} evening={evening} />}
          {view === 'walk' && <Walk plan={plan} />}
          {view === 'plot' && <Plot plan={plan} />}
        </Suspense>
      </div>
      <p className="muted">{hints[view]}</p>
    </div>
  )
}
