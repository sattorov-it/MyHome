import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { useToast } from '../ui.jsx'
import PlotMap from './PlotMap.jsx'

const shapes = { Gable: 'Двускатная', Hip: 'Четырёхскатная', Flat: 'Плоская' }
const fences = { Wood: 'Деревянный', Brick: 'Кирпичный', Metal: 'Металлический', None: 'Без забора' }
const roofColors = ['#9e3b2a', '#6b4230', '#2f5d46', '#2f4a73', '#3c4047']
const houseColors = ['#efe3cc', '#f4f4f1', '#e8c27a', '#c98566', '#b9c4cc']
const fenceColors = ['#c9a06c', '#7a4a2b', '#a4503c', '#4a5057', '#e9e6df']
const terraces = { Open: 'Открытая', Railing: 'С перилами', Canopy: 'С навесом', Gazebo: 'Беседка' }
const places = { Left: 'Слева', Back: 'Сзади', Right: 'Справа' }

// с какой стороны дома сейчас стоит постройка
function placeOf(plan, item) {
  if (item.x + item.width <= plan.houseX) return 'Left'
  return item.x >= plan.houseX + plan.width ? 'Right' : 'Back'
}

// Участок в 3D и выбор крыши, цвета стен и забора. Выбор сохраняется в базе
export default function PlotCard({ plan, homeId, floors = 1 }) {
  const toast = useToast()
  const [look, setLook] = useState(null)
  // вид террасы запоминается в этом браузере
  const [terrace, setTerrace] = useState(() => { try { return localStorage.getItem(`terrace-${homeId}`) || 'Open' } catch { return 'Open' } })
  const garage = plan.outdoor.find((o) => o.kind === 'Garage')
  const pool = plan.outdoor.find((o) => o.kind === 'Pool')

  useEffect(() => {
    api.home(homeId).then(({ roofShape, roofColor, houseColor, fenceKind, fenceColor }) => setLook({ roofShape, roofColor, houseColor, fenceKind, fenceColor }))
      .catch((e) => toast(e.message, true))
  }, [homeId])

  function change(key, value) {
    const next = { ...look, [key]: value }
    setLook(next)
    api.setExterior(homeId, next).catch((e) => toast(e.message, true))
  }

  function chooseTerrace(value) {
    setTerrace(value)
    try { localStorage.setItem(`terrace-${homeId}`, value) } catch { /* браузер запретил память */ }
  }

  async function place(kind, value) {
    try {
      await api.placeOutdoor(plan.id, { kind, place: value })
      window.dispatchEvent(new Event('myhome:changed'))
    } catch (e) {
      toast(e.message, true)
    }
  }

  const buttons = (options, current, choose) => (
    <div className="row">
      {Object.entries(options).map(([value, label]) => <button key={value} className={current === value ? 'small' : 'ghost small'} onClick={() => choose(value)}>{label}</button>)}
    </div>
  )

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
        <div className="exterior-groups">
          <section>
            <h4>🏠 Крыша</h4>
            <small>Форма</small>{choice('roofShape', shapes)}
            <small>Цвет</small>{colors('roofColor', roofColors)}
          </section>
          <section>
            <h4>🧱 Стены дома</h4>
            <small>Цвет</small>{colors('houseColor', houseColors)}
          </section>
          <section>
            <h4>🚧 Забор</h4>
            <small>Материал</small>{choice('fenceKind', fences)}
            {look.fenceKind !== 'None' && <><small>Цвет</small>{colors('fenceColor', fenceColors)}</>}
          </section>
          {plan.outdoor.length > 0 && <section>
            <h4>🌳 Двор</h4>
            {plan.outdoor.some((o) => o.kind === 'Terrace') && <><small>Вид террасы</small>{buttons(terraces, terrace, chooseTerrace)}</>}
            {garage && <><small>Где гараж</small>{buttons(places, placeOf(plan, garage), (v) => place('Garage', v))}</>}
            {pool && <><small>Где бассейн</small>{buttons(places, placeOf(plan, pool), (v) => place('Pool', v))}</>}
          </section>}
        </div>
        <PlotMap plan={plan} look={{ ...look, terrace }} floors={floors} />
      </>}
    </div>
  )
}
