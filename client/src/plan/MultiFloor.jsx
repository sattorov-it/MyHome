import { useState } from 'react'
import { Card } from '../ui.jsx'
import Plan2D from './Plan2D.jsx'
import Plan3D from './Plan3D.jsx'
import UpperFloor from './UpperFloor.jsx'
import { openingsOf } from './geometry.js'
import { findStair } from './stairs.js'
import { floorsOf } from './floors.js'

// Этажи дома: планы обоих этажей и весь дом в 3D
export default function MultiFloor({ homeId, plans, plan }) {
  const [current, setCurrent] = useState(0)
  const [view, setView] = useState('2d')

  if (!plan) return <Card>Сначала создай планировку дома.</Card>

  const floors = floorsOf(plans, plan)
  const index = Math.min(current, floors.length - 1)
  const stair = floors.length > 1 ? findStair(floors[0], floors[1]) : null

  return (
    <Card title="Этажи">
      {plan.plotWidth > plan.width + 0.1 ? <UpperFloor homeId={homeId} /> : <p className="muted">2 этаж можно построить только в доме на участке</p>}
      <div className="row" style={{ margin: '12px 0' }}>
        {floors.map((p, i) => <button key={p.id} className={i === index ? '' : 'ghost'} onClick={() => setCurrent(i)}>Этаж {i + 1}</button>)}
      </div>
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
