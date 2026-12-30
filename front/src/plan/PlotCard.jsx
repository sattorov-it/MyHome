import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { useToast } from '../ui.jsx'
import PlotMap from './PlotMap.jsx'

const shapes = { Gable: 'Двускатная', Hip: 'Четырёхскатная', Flat: 'Плоская' }
const fences = { Wood: 'Деревянный', Brick: 'Кирпичный', Metal: 'Металлический', None: 'Без забора' }
const roofColors = ['#9e3b2a', '#6b4230', '#2f5d46', '#2f4a73', '#3c4047']
const houseColors = ['#efe3cc', '#f4f4f1', '#e8c27a', '#c98566', '#b9c4cc']
const fenceColors = ['#c9a06c', '#7a4a2b', '#a4503c', '#4a5057', '#e9e6df']

// Участок в 3D и выбор крыши, цвета стен и забора. Выбор сохраняется в базе
export default function PlotCard({ plan, homeId, floors = 1 }) {
  const toast = useToast()
  const [look, setLook] = useState(null)

  useEffect(() => {
    api.home(homeId).then(({ roofShape, roofColor, houseColor, fenceKind, fenceColor }) => setLook({ roofShape, roofColor, houseColor, fenceKind, fenceColor }))
      .catch((e) => toast(e.message, true))
  }, [homeId])

  function change(key, value) {
    const next = { ...look, [key]: value }
    setLook(next)
    api.setExterior(homeId, next).catch((e) => toast(e.message, true))
  }

  const choice = (key, options) => (
    <div className="row">
      {Object.entries(options).map(([value, label]) => <button key={value} className={look[key] === value ? 'small' : 'ghost small'} onClick={() => change(key, value)}>{label}</button>)}
    </div>
  )
  const colors = (key, list) => (
    <div className="row">
      {list.map((color) => <button key={color} aria-label={color} className={look[key] === color ? 'color on' : 'color'} style={{ background: color }} onClick={() => change(key, color)} />)}
    </div>
  )

  return (
    <div className="card">
      <h3 style={{ marginBottom: 10 }}>Участок {plan.plotWidth.toFixed(1)} × {plan.plotDepth.toFixed(1)} м</h3>
      {look && <>
        <div className="exterior">
          <span>Крыша</span><div className="row">{choice('roofShape', shapes)}{colors('roofColor', roofColors)}</div>
          <span>Стены дома</span>{colors('houseColor', houseColors)}
          <span>Забор</span><div className="row">{choice('fenceKind', fences)}{look.fenceKind !== 'None' && colors('fenceColor', fenceColors)}</div>
        </div>
        <PlotMap plan={plan} look={look} floors={floors} />
      </>}
    </div>
  )
}
