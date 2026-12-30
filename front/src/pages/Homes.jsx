import { tr } from '../i18n/index.js'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api.js'
import { budgets, homeKinds } from '../labels.js'
import { Card, Pager, Select, useToast } from '../ui.jsx'

export default function Homes() {
  const toast = useToast()
  const [params] = useSearchParams()
  const [filter, setFilter] = useState({ search: params.get('search') || '', kind: '', page: 1, pageSize: 12 })
  const [result, setResult] = useState(null)

  const load = () => api.homes(filter).then(setResult).catch((e) => toast(e.message, true))
  useEffect(() => { load() }, [filter])

  async function remove(home) {
    if (!window.confirm(tr(`Удалить проект «${home.name}»?`))) return
    try {
      await api.deleteHome(home.id)
      load()
    } catch (e) {
      toast(e.message, true)
    }
  }

  return (
    <>
      <div className="page-head">
        <h1>Мои проекты</h1>
        <Link to="/homes/new" className="button">+ Новый проект</Link>
      </div>
      <div className="row" style={{ marginBottom: 16 }}>
        <input className="grow" placeholder="Поиск по названию…" aria-label="Поиск" value={filter.search} onChange={(e) => setFilter({ ...filter, search: e.target.value, page: 1 })} />
        <div><Select value={filter.kind} empty="Все виды" options={homeKinds} onChange={(kind) => setFilter({ ...filter, kind, page: 1 })} /></div>
      </div>

      {!result && <div className="center">Загрузка…</div>}
      {result && result.data.length === 0 && <Card><div className="center">Проектов пока нет. Нажмите «+ Новый проект».</div></Card>}
      <div className="grid">
        {result?.data.map((home) => (
          <Card key={home.id} className="home-card">
            <h3>{home.name}</h3>
            <div className="row">
              <span className="badge">{homeKinds[home.kind]}</span>
              <span className="badge">{home.areaM2} м²</span>
              <span className="badge">{budgets[home.budget]}</span>
            </div>
            <p className="muted">{home.variantCount ? `${home.variantCount} вариант(а) плана` : 'План ещё не создан'}</p>
            <div className="row">
              <Link to={`/homes/${home.id}`} className="button small">Открыть</Link>
              <Link to={`/homes/${home.id}/edit`} className="button ghost small">Изменить</Link>
              <button className="danger small" onClick={() => remove(home)}>Удалить</button>
            </div>
          </Card>
        ))}
      </div>
      {result && <Pager page={result.page} totalPages={result.totalPages} onChange={(page) => setFilter({ ...filter, page })} />}
    </>
  )
}
