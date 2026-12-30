import { Suspense, lazy } from 'react'

const Plot3D = lazy(() => import('./Plot3D.jsx'))

export default function PlotMap({ plan, look, floors }) {
  return (
    <div className="view3d">
      <Suspense fallback={<div className="center">Загрузка участка…</div>}><Plot3D plan={plan} look={look} floors={floors} /></Suspense>
    </div>
  )
}
