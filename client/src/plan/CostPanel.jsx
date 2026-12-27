import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { money } from '../labels.js'
import { Card, useToast } from '../ui.jsx'

export default function CostPanel({ plan }) {
  const toast = useToast()
  const [cost, setCost] = useState(null)
  useEffect(() => { api.cost(plan.id).then(setCost).catch((e) => toast(e.message, true)) }, [plan])

  if (!cost) return <div className="center">Боршавӣ…</div>
  return (
    <div className="two">
      <Card title="Нархи тахминӣ">
        <div className="total">{money(cost.total)}</div>
        <p className="muted">{money(cost.perM2)} барои 1 м²</p>
        <div className="table-wrap"><table>
          <thead><tr><th>Гурӯҳ</th><th>Ном</th><th>Миқдор</th><th className="num">Нарх</th><th className="num">Ҷамъ</th></tr></thead>
          <tbody>{cost.lines.map((l, i) => (
            <tr key={i}><td>{l.group}</td><td>{l.name}</td><td>{l.quantity} {l.unit}</td><td className="num">{money(l.price)}</td><td className="num">{money(l.sum)}</td></tr>
          ))}</tbody>
        </table></div>
        <p className="muted" style={{ marginTop: 10 }}>{cost.note}</p>
      </Card>
      <Card title="Марҳилаҳои сохтмон">
        <table>
          <thead><tr><th>Марҳила</th><th>%</th><th>Ҳафта</th><th className="num">Ҷамъ</th></tr></thead>
          <tbody>{cost.stages.map((s) => (
            <tr key={s.name}><td>{s.name}</td><td>{s.percent}</td><td>{s.weeks}</td><td className="num">{money(s.sum)}</td></tr>
          ))}</tbody>
        </table>
      </Card>
    </div>
  )
}
