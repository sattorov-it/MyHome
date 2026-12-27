import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { Card, useToast } from '../ui.jsx'

export default function VotesPanel({ home, onChanged }) {
  const toast = useToast()
  const [votes, setVotes] = useState([])
  const link = home.shareCode && `${window.location.origin}/shared/${home.shareCode}`
  const fail = (e) => toast(e.message, true)

  const load = () => api.votes(home.id).then(setVotes).catch(fail)
  useEffect(() => { load() }, [home.id])

  const action = (work) => work().then(onChanged).catch(fail)

  return (
    <div className="two">
      <Card title="Пайванд барои оила">
        <p className="muted" style={{ marginBottom: 12 }}>Хешовандон бе қайдгирӣ планҳоро мебинанд ва овоз медиҳанд</p>
        {link ? <>
          <input readOnly aria-label="Пайванд" value={link} onFocus={(e) => e.target.select()} />
          <div className="row" style={{ marginTop: 10 }}>
            <button onClick={() => navigator.clipboard.writeText(link).then(() => toast('Нусха шуд'), fail)}>Нусха гирифтан</button>
            <button className="danger" onClick={() => action(() => api.stopSharing(home.id))}>Хомӯш кардан</button>
          </div>
        </> : <button onClick={() => action(() => api.share(home.id))}>Пайванд сохтан</button>}
      </Card>
      <Card title="Натиҷаи овоздиҳӣ" extra={<button className="ghost small" onClick={load}>↻ Навсозӣ</button>}>
        <table>
          <thead><tr><th>Вариант</th><th>Овоз</th><th>Миёна</th><th>Шарҳҳо</th></tr></thead>
          <tbody>{votes.map((v) => (
            <tr key={v.variantId}><td>{v.number}</td><td>{v.votes}</td><td>{v.votes ? '★ ' + v.average : '—'}</td><td>{v.comments.map((c, i) => <div key={i}>{c}</div>)}</td></tr>
          ))}</tbody>
        </table>
      </Card>
    </div>
  )
}
