import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import { budgets, kinds } from '../text.js'
import { Head, Pager, Select, useToast } from '../ui.jsx'

export default function Dashboard() {
  const toast = useToast()
  const [filter, setFilter] = useState({ search: '', kind: '', page: 1, pageSize: 9 })
  const [result, setResult] = useState(null)
  const load = () => api.homes(filter).then(setResult).catch((e) => toast(e.message, true))
  useEffect(() => { load() }, [filter])

  async function remove(home) {
    if (!window.confirm(`Удалить проект «${home.name}»?`)) return
    await api.deleteHome(home.id).then(load).catch((e) => toast(e.message, true))
  }

  const homes = result?.data || []
  const stats = [
    ['Проектов на странице', homes.length],
    ['Вариантов планов', homes.reduce((sum, h) => sum + h.variantCount, 0)],
    ['Общая площадь', homes.reduce((sum, h) => sum + h.areaM2, 0) + ' м²']
  ]

  return (
    <>
      <Head over="Рабочий стол" title="Мои проекты"><Link className="button" to="/new">＋ Новый проект</Link></Head>
      <div className="stats">{stats.map(([label, value]) => <div key={label}><b>{value}</b><span>{label}</span></div>)}</div>
      <div className="row filters">
        <input className="grow" placeholder="Поиск по названию…" aria-label="Поиск" value={filter.search} onChange={(e) => setFilter({ ...filter, search: e.target.value, page: 1 })} />
        <Select label="Тип" value={filter.kind} empty="Все типы" options={kinds} onChange={(kind) => setFilter({ ...filter, kind, page: 1 })} />
      </div>
      {result && !homes.length && <div className="empty box">Проектов пока нет. Нажмите «Новый проект».</div>}
      <div className="cards">
        {homes.map((h) => (
          <article key={h.id} className="project">
            <Link to={`/projects/${h.id}`} className="cover"><span>{h.kind === 'Land' ? '⌂' : '▥'}</span></Link>
            <h3>{h.name}</h3>
            <p className="muted">{kinds[h.kind]} · {h.areaM2} м² · {budgets[h.budget]}</p>
            <p className="muted">{h.variantCount ? `Вариантов: ${h.variantCount}` : 'План ещё не создан'}</p>
            <div className="row">
              <Link className="button small" to={`/projects/${h.id}`}>Открыть</Link>
              <Link className="button soft small" to={`/projects/${h.id}/edit`}>Изменить</Link>
              <button className="danger small" onClick={() => remove(h)}>Удалить</button>
            </div>
          </article>
        ))}
      </div>
      <Pager result={result} onChange={(page) => setFilter({ ...filter, page })} />
    </>
  )
}
