import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { money } from '../labels.js'
import { Card, useToast } from '../ui.jsx'

export default function CostPanel({ plan }) {
  const toast = useToast()
  const [cost, setCost] = useState(null)
  useEffect(() => { api.cost(plan.id).then(setCost).catch((e) => toast(e.message, true)) }, [plan])

  if (!cost) return <div className="center">Загрузка…</div>
  return (
    <div className="two">
      <Card title="Примерная цена">
        <div className="total">{money(cost.total)}</div>
        <p className="muted">{money(cost.perM2)} за 1 м²</p>
        <div className="table-wrap"><table>
          <thead><tr><th>Группа</th><th>Название</th><th>Количество</th><th className="num">Цена</th><th className="num">Сумма</th></tr></thead>
          <tbody>{cost.lines.map((l, i) => (
            <tr key={i}><td>{l.group}</td><td>{l.name}</td><td>{l.quantity} {l.unit}</td><td className="num">{money(l.price)}</td><td className="num">{money(l.sum)}</td></tr>
          ))}</tbody>
        </table></div>
        <p className="muted" style={{ marginTop: 10 }}>{cost.note}</p>
      </Card>
      <Card title="Этапы строительства">
        <table>
          <thead><tr><th>Этап</th><th>%</th><th>Недель</th><th className="num">Сумма</th></tr></thead>
          <tbody>{cost.stages.map((s) => (
            <tr key={s.name}><td>{s.name}</td><td>{s.percent}</td><td>{s.weeks}</td><td className="num">{money(s.sum)}</td></tr>
          ))}</tbody>
        </table>
      </Card>
    </div>
  )
}
