import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { money } from '../labels.js'
import Plan2D from './Plan2D.jsx'
import { openingsOf } from './geometry.js'

// Лист для PDF: чертёж и список комнат. Виден только при печати
export default function PrintSheet({ home, plan, upper }) {
  const rooms = [...plan.spaces, ...(upper?.spaces || [])]
  const total = rooms.reduce((sum, s) => sum + s.area, 0)
  const [cost, setCost] = useState(null) // смета
  useEffect(() => { api.cost(plan.id).then(setCost).catch(() => setCost(null)) }, [plan])

  return (
    <div className="print-sheet">
      <h1>{home.name}</h1>
      <p>Вариант {plan.number} · дом {plan.width.toFixed(1)} × {plan.depth.toFixed(1)} м · участок {home.areaM2} м²</p>
      <Plan2D plan={plan} />
      {upper && <div style={{ breakInside: 'avoid' }}><h3>2 этаж</h3><Plan2D plan={{ ...upper, openings: openingsOf(upper, 1) }} /></div>}
      <table>
        <thead><tr><th>Комната</th><th>Размер, м</th><th className="num">Площадь, м²</th></tr></thead>
        <tbody>
          {rooms.map((s) => <tr key={s.id}><td>{s.name}</td><td>{s.width} × {s.depth}</td><td className="num">{s.area.toFixed(1)}</td></tr>)}
          <tr><th>Всего</th><th /><th className="num">{total.toFixed(1)}</th></tr>
        </tbody>
      </table>

      {cost && <>
        <h3>Смета</h3>
        <table>
          <thead><tr><th>Группа</th><th>Название</th><th>Количество</th><th className="num">Цена</th><th className="num">Сумма</th></tr></thead>
          <tbody>
            {cost.lines.map((l, i) => <tr key={i}><td>{l.group}</td><td>{l.name}</td><td>{l.quantity} {l.unit}</td><td className="num">{money(l.price)}</td><td className="num">{money(l.sum)}</td></tr>)}
            <tr><th>Всего</th><th /><th /><th /><th className="num">{money(cost.total)}</th></tr>
          </tbody>
        </table>
        <h3>Этапы строительства</h3>
        <table>
          <thead><tr><th>Этап</th><th>%</th><th>Недель</th><th className="num">Сумма</th></tr></thead>
          <tbody>{cost.stages.map((s) => <tr key={s.name}><td>{s.name}</td><td>{s.percent}</td><td>{s.weeks}</td><td className="num">{money(s.sum)}</td></tr>)}</tbody>
        </table>
        <p>{cost.note}</p>
      </>}
    </div>
  )
}
