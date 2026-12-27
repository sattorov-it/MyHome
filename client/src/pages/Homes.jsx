import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import { budgets, homeKinds } from '../labels.js'
import { Card, Pager, Select, useToast } from '../ui.jsx'

export default function Homes() {
  const toast = useToast()
  const [filter, setFilter] = useState({ search: '', kind: '', page: 1, pageSize: 12 })
  const [result, setResult] = useState(null)

  const load = () => api.homes(filter).then(setResult).catch((e) => toast(e.message, true))
  useEffect(() => { load() }, [filter])

  async function remove(home) {
    if (!window.confirm(`Лоиҳаи «${home.name}» нест карда шавад?`)) return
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
        <h1>Лоиҳаҳои ман</h1>
        <Link to="/homes/new" className="button">+ Лоиҳаи нав</Link>
      </div>
      <div className="row" style={{ marginBottom: 16 }}>
        <input className="grow" placeholder="Ҷустуҷӯ аз рӯи ном…" aria-label="Ҷустуҷӯ" value={filter.search} onChange={(e) => setFilter({ ...filter, search: e.target.value, page: 1 })} />
        <div><Select value={filter.kind} empty="Ҳамаи навъҳо" options={homeKinds} onChange={(kind) => setFilter({ ...filter, kind, page: 1 })} /></div>
      </div>

      {!result && <div className="center">Боршавӣ…</div>}
      {result && result.data.length === 0 && <Card><div className="center">Ҳоло лоиҳа нест. «+ Лоиҳаи нав»-ро пахш кунед.</div></Card>}
      <div className="grid">
        {result?.data.map((home) => (
          <Card key={home.id} className="home-card">
            <h3>{home.name}</h3>
            <div className="row">
              <span className="badge">{homeKinds[home.kind]}</span>
              <span className="badge">{home.areaM2} м²</span>
              <span className="badge">{budgets[home.budget]}</span>
            </div>
            <p className="muted">{home.variantCount ? `${home.variantCount} варианти план` : 'План ҳанӯз сохта нашудааст'}</p>
            <div className="row">
              <Link to={`/homes/${home.id}`} className="button small">Кушодан</Link>
              <Link to={`/homes/${home.id}/edit`} className="button ghost small">Таҳрир</Link>
              <button className="danger small" onClick={() => remove(home)}>Нест кардан</button>
            </div>
          </Card>
        ))}
      </div>
      {result && <Pager page={result.page} totalPages={result.totalPages} onChange={(page) => setFilter({ ...filter, page })} />}
    </>
  )
}
