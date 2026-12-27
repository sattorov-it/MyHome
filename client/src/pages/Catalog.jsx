import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { budgets, money, products, surfaces } from '../text.js'
import { Box, Field, Head, Pager, Segments, Select, useToast } from '../ui.jsx'

const empty = { kind: 'Sofa', name: '', level: 'Standard', width: 1, depth: 1, height: 1, color: '#8d6f4d', price: 100 }
const numbers = [['width', 'Ширина, м', 0.1, 5], ['depth', 'Глубина, м', 0.1, 5], ['height', 'Высота, м', 0.01, 3], ['price', 'Цена', 0, 1000000]]

export default function Catalog({ isAdmin }) {
  const toast = useToast()
  const [tab, setTab] = useState('furniture')
  const [filter, setFilter] = useState({ kind: '', level: '', maxPrice: '', page: 1, pageSize: 12 })
  const [result, setResult] = useState(null)
  const [materials, setMaterials] = useState([])
  const [themes, setThemes] = useState([])
  const [form, setForm] = useState(null)
  const fail = (e) => toast(e.message, true)
  const change = (name, value) => setFilter({ ...filter, [name]: value, page: 1 })

  const load = () => api.products(filter).then(setResult).catch(fail)
  useEffect(() => { load() }, [filter])
  useEffect(() => {
    api.materials().then(setMaterials).catch(fail)
    api.themes().then(setThemes).catch(fail)
  }, [])

  async function save(e) {
    e.preventDefault()
    const dto = { ...form, width: Number(form.width), depth: Number(form.depth), height: Number(form.height), price: Number(form.price) }
    try {
      if (form.id) await api.updateProduct(form.id, dto)
      else await api.addProduct(dto)
      toast('Сохранено')
      setForm(null)
      load()
    } catch (error) {
      fail(error)
    }
  }

  async function remove(product) {
    if (window.confirm(`Удалить «${product.name}»?`)) await api.deleteProduct(product.id).then(load).catch(fail)
  }

  return (
    <>
      <Head over="Всё для дома" title="Каталог">
        <Segments value={tab} onChange={setTab} options={{ furniture: 'Мебель', materials: 'Материалы', themes: 'Стили' }} />
        {isAdmin && tab === 'furniture' && <button onClick={() => setForm(empty)}>＋ Добавить</button>}
      </Head>

      {tab === 'furniture' && <>
        {form && <Box title={form.id ? 'Изменить мебель' : 'Новая мебель'}>
          <form onSubmit={save}>
            <div className="grid">
              <Field label="Название"><input required maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
              <Field label="Вид"><Select value={form.kind} options={products} onChange={(kind) => setForm({ ...form, kind })} /></Field>
              <Field label="Уровень"><Select value={form.level} options={budgets} onChange={(level) => setForm({ ...form, level })} /></Field>
              <Field label="Цвет"><input type="color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} /></Field>
              {numbers.map(([key, label, min, max]) => <Field key={key} label={label}><input type="number" step="0.01" min={min} max={max} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></Field>)}
            </div>
            <div className="row"><button>Сохранить</button><button type="button" className="soft" onClick={() => setForm(null)}>Отмена</button></div>
          </form>
        </Box>}
        <div className="row filters">
          <Select label="Вид" value={filter.kind} empty="Все виды" options={products} onChange={(v) => change('kind', v)} />
          <Select label="Уровень" value={filter.level} empty="Все уровни" options={budgets} onChange={(v) => change('level', v)} />
          <input type="number" min="0" placeholder="Цена до…" aria-label="Цена до" value={filter.maxPrice} onChange={(e) => change('maxPrice', e.target.value)} />
        </div>
        <div className="cards narrow">
          {result?.data.map((p) => (
            <article key={p.id} className="product">
              <div className="sample" style={{ background: p.color }} />
              <h3>{p.name}</h3>
              <p className="muted">{products[p.kind]} · {p.width}×{p.depth}×{p.height} м</p>
              <b className="price">{money(p.price)}</b>
              {isAdmin && <div className="row"><button className="soft small" onClick={() => setForm(p)}>Изменить</button><button className="danger small" onClick={() => remove(p)}>Удалить</button></div>}
            </article>
          ))}
        </div>
        <Pager result={result} onChange={(page) => setFilter({ ...filter, page })} />
      </>}

      {tab === 'materials' && <div className="cards narrow">
        {materials.map((m) => <article key={m.id} className="product"><div className="sample" style={{ background: m.color }} /><h3>{m.name}</h3><p className="muted">{surfaces[m.surface]} · {budgets[m.level]}</p><b className="price">{money(m.pricePerM2)} / м²</b></article>)}
      </div>}

      {tab === 'themes' && <div className="cards">
        {themes.map((t) => <article key={t.code} className="product"><div className="sample tri">{[t.wallColor, t.accentColor, t.woodColor].map((c) => <i key={c} style={{ background: c }} />)}</div><h3>{t.name}</h3></article>)}
      </div>}
    </>
  )
}
