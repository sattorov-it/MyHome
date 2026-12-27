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
      <Card title="Ссылка для семьи">
        <p className="muted" style={{ marginBottom: 12 }}>Родственники без регистрации увидят планы и проголосуют</p>
        {link ? <>
          <input readOnly aria-label="Ссылка" value={link} onFocus={(e) => e.target.select()} />
          <div className="row" style={{ marginTop: 10 }}>
            <button onClick={() => navigator.clipboard.writeText(link).then(() => toast('Скопировано'), fail)}>Копировать</button>
            <button className="danger" onClick={() => action(() => api.stopSharing(home.id))}>Отключить</button>
          </div>
        </> : <button onClick={() => action(() => api.share(home.id))}>Создать ссылку</button>}
      </Card>
      <Card title="Результаты голосования" extra={<button className="ghost small" onClick={load}>↻ Обновить</button>}>
        <table>
          <thead><tr><th>Вариант</th><th>Голоса</th><th>Средняя</th><th>Комментарии</th></tr></thead>
          <tbody>{votes.map((v) => (
            <tr key={v.variantId}><td>{v.number}</td><td>{v.votes}</td><td>{v.votes ? '★ ' + v.average : '—'}</td><td>{v.comments.map((c, i) => <div key={i}>{c}</div>)}</td></tr>
          ))}</tbody>
        </table>
      </Card>
    </div>
  )
}
