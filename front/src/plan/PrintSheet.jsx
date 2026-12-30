import Plan2D from './Plan2D.jsx'
import { openingsOf } from './geometry.js'

// Лист для PDF: чертёж и список комнат. Виден только при печати
export default function PrintSheet({ home, plan, upper }) {
  const rooms = [...plan.spaces, ...(upper?.spaces || [])]
  const total = rooms.reduce((sum, s) => sum + s.area, 0)

  return (
    <div className="print-sheet">
      <h1>{home.name}</h1>
      <p>Вариант {plan.number} · дом {plan.width.toFixed(1)} × {plan.depth.toFixed(1)} м · участок {home.areaM2} м²</p>
      <Plan2D plan={plan} />
      {upper && <><h3>2 этаж</h3><Plan2D plan={{ ...upper, openings: openingsOf(upper, 1) }} /></>}
      <table>
        <thead><tr><th>Комната</th><th>Размер, м</th><th className="num">Площадь, м²</th></tr></thead>
        <tbody>
          {rooms.map((s) => <tr key={s.id}><td>{s.name}</td><td>{s.width} × {s.depth}</td><td className="num">{s.area.toFixed(1)}</td></tr>)}
          <tr><th>Всего</th><th /><th className="num">{total.toFixed(1)}</th></tr>
        </tbody>
      </table>
    </div>
  )
}
