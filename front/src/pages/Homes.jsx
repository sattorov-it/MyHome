import { tr } from '../i18n/index.js'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api.js'
import { budgets, homeKinds } from '../labels.js'
import { Card, Pager, Select, useToast } from '../ui.jsx'
import Icon from '../Icon.jsx'

const sorts = { new: 'Сначала новые', old: 'Сначала старые', area: 'По площади' }
const compare = {
  new: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
  old: (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
  area: (a, b) => b.areaM2 - a.areaM2
}
const starts = [
  { to: '/homes/new', icon: 'plan', title: 'Создать с нуля', text: 'Укажите участок и комнаты' },
  { to: '/architect', icon: 'ai', title: 'AI Архитектор', text: 'Опишите дом словами' },
  { to: '/catalog', icon: 'catalog', title: 'Каталог', text: 'Мебель, материалы и стили' }
]

export default function Homes() {
  const toast = useToast()
  const [params] = useSearchParams()
  const [filter, setFilter] = useState({ search: params.get('search') || '', kind: '', page: 1, pageSize: 12 })
  const [result, setResult] = useState(null)
  const [sort, setSort] = useState('new')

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
        <div><Select value={sort} options={sorts} onChange={setSort} /></div>
      </div>
      <div className="row chips">
        {[['', 'Все проекты'], ...Object.entries(homeKinds)].map(([kind, label]) => (
          <button key={kind} className={filter.kind === kind ? 'chip ghost on' : 'chip ghost'} onClick={() => setFilter({ ...filter, kind, page: 1 })}>{label}</button>
        ))}
      </div>

      {!result && <div className="center">Загрузка…</div>}
      {result && result.data.length === 0 && (filter.search || filter.kind
        ? <Card><div className="center">Ничего не найдено.</div></Card>
        : <Card className="empty">
            <Icon name="folder" />
            <h3>Создайте свой первый проект</h3>
            <p className="muted">Выберите, с чего начать.</p>
            <div className="starts">
              {starts.map((s) => (
                <Link key={s.to} to={s.to} className="start"><Icon name={s.icon} /><b>{s.title}</b><small>{s.text}</small></Link>
              ))}
            </div>
          </Card>)}
      <div className="grid">
        {result?.data.slice().sort(compare[sort]).map((home) => (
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
