import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { money } from '../text.js'
import { Box, useToast } from '../ui.jsx'

export default function Estimate({ plan }) {
  const toast = useToast()
  const [cost, setCost] = useState(null)
  useEffect(() => { api.cost(plan.id).then(setCost).catch((e) => toast(e.message, true)) }, [plan])
  if (!cost) return <div className="empty">Считаю…</div>

  return (
    <>
      <div className="stats">
        <div><b>{money(cost.total)}</b><span>Всего</span></div>
        <div><b>{money(cost.perM2)}</b><span>За 1 м²</span></div>
        <div><b>{cost.stages.reduce((sum, s) => sum + s.weeks, 0)} нед.</b><span>Срок работ</span></div>
      </div>
      <Box title="Этапы">
        {cost.stages.map((s) => (
          <div key={s.name} className="stage">
            <span>{s.name} · {s.weeks} нед.</span><b>{money(s.sum)}</b>
            <i><u style={{ width: s.percent + '%' }} /></i>
          </div>
        ))}
      </Box>
      <Box title="Расчёт">
        <table>
          <thead><tr><th>Группа</th><th>Название</th><th>Количество</th><th className="num">Цена</th><th className="num">Сумма</th></tr></thead>
          <tbody>{cost.lines.map((l, i) => <tr key={i}><td>{l.group}</td><td>{l.name}</td><td>{l.quantity} {l.unit}</td><td className="num">{money(l.price)}</td><td className="num">{money(l.sum)}</td></tr>)}</tbody>
        </table>
        <p className="muted">{cost.note}</p>
      </Box>
    </>
  )
}
