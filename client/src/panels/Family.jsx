import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { Box, useToast } from '../ui.jsx'

export default function Family({ home, onChanged }) {
  const toast = useToast()
  const [votes, setVotes] = useState([])
  const link = home.shareCode && `${window.location.origin}/shared/${home.shareCode}`
  const fail = (e) => toast(e.message, true)
  const load = () => api.votes(home.id).then(setVotes).catch(fail)
  useEffect(() => { load() }, [home.id])
  const action = (work) => work().then(onChanged).catch(fail)

  return (
    <div className="two">
      <Box title="Ссылка для семьи">
        <p className="muted">Родные без регистрации посмотрят планы и проголосуют.</p>
        {link ? <>
          <input readOnly aria-label="Ссылка" value={link} onFocus={(e) => e.target.select()} />
          <div className="row">
            <button onClick={() => navigator.clipboard.writeText(link).then(() => toast('Скопировано'), fail)}>Копировать</button>
            <button className="danger" onClick={() => action(() => api.unshare(home.id))}>Отключить</button>
          </div>
        </> : <button onClick={() => action(() => api.share(home.id))}>Создать ссылку</button>}
      </Box>
      <Box title="Голоса" extra={<button className="soft small" onClick={load}>↻ Обновить</button>}>
        <table>
          <thead><tr><th>Вариант</th><th>Голосов</th><th>Средняя</th><th>Комментарии</th></tr></thead>
          <tbody>{votes.map((v) => <tr key={v.variantId}><td>{v.number}</td><td>{v.votes}</td><td>{v.votes ? '★ ' + v.average : '—'}</td><td>{v.comments.map((c, i) => <div key={i}>{c}</div>)}</td></tr>)}</tbody>
        </table>
      </Box>
    </div>
  )
}
