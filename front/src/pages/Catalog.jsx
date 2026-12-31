import { tr } from '../i18n/index.js'
import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { budgets, money, products, surfaces } from '../labels.js'
import { Card, Field, Pager, Select, useToast } from '../ui.jsx'

const emptyMaterial = { surface: 'Floor', name: '', level: 'Standard', color: '#b38a5e', pricePerM2: 100 }
const empty = { kind: 'Sofa', name: '', level: 'Standard', width: 1, depth: 1, height: 1, color: '#8d6f4d', price: 100 }

export default function Catalog() {
  const isAdmin = useAuth().user.role === 'Admin'
  const toast = useToast()
  const [filter, setFilter] = useState({ kind: '', level: '', maxPrice: '', page: 1, pageSize: 12 })
  const [result, setResult] = useState(null)
  const [materials, setMaterials] = useState([])
  const [themes, setThemes] = useState([])
  const [buildPrices, setBuildPrices] = useState([])
  const [form, setForm] = useState(empty)
  const [editId, setEditId] = useState(null)
  const [material, setMaterial] = useState(emptyMaterial)
  const [materialId, setMaterialId] = useState(null)
  const change = (name, value) => setFilter({ ...filter, [name]: value, page: 1 })
  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value })
  const fail = (e) => toast(e.message, true)

  const load = () => api.products(filter).then(setResult).catch(fail)
  useEffect(() => { load() }, [filter])
  useEffect(() => {
    api.materials().then(setMaterials).catch(fail)
    api.themes().then(setThemes).catch(fail)
    if (isAdmin) api.buildPrices().then(setBuildPrices).catch(fail)
  }, [])

  async function saveBuildPrices(e) {
    e.preventDefault()
    try {
      for (const p of buildPrices) await api.setBuildPrice({ level: p.level, price: Number(p.price) })
      toast('Сохранено')
    } catch (error) {
      fail(error)
    }
  }

  const loadMaterials = () => api.materials().then(setMaterials).catch(fail)

  function resetMaterial() {
    setMaterial(emptyMaterial)
    setMaterialId(null)
  }

  async function saveMaterial(e) {
    e.preventDefault()
    const dto = { ...material, pricePerM2: Number(material.pricePerM2) }
    try {
      if (materialId) await api.updateMaterial(materialId, dto)
      else await api.addMaterial(dto)
      toast('Сохранено')
      resetMaterial()
      loadMaterials()
    } catch (error) {
      fail(error)
    }
  }

  async function removeMaterial(item) {
    if (!window.confirm(tr(`Удалить «${item.name}»?`))) return
    try {
      await api.deleteMaterial(item.id)
      resetMaterial()
      loadMaterials()
    } catch (error) {
      fail(error)
    }
  }

  function reset() {
    setForm(empty)
    setEditId(null)
  }

  async function save(e) {
    e.preventDefault()
    const dto = { ...form, width: Number(form.width), depth: Number(form.depth), height: Number(form.height), price: Number(form.price) }
    try {
      if (editId) await api.updateProduct(editId, dto)
      else await api.addProduct(dto)
      toast('Сохранено')
      reset()
      load()
    } catch (error) {
      fail(error)
    }
  }

  async function remove(product) {
    if (!window.confirm(tr(`Удалить «${product.name}»?`))) return
    try {
      await api.deleteProduct(product.id)
      load()
    } catch (e) {
      fail(e)
    }
  }

  return (
    <>
      <div className="page-head"><h1>Каталог</h1></div>
      <div className="stack">
        <Card title="Мебель">
          <div className="row" style={{ marginBottom: 8 }}>
            <div className="grow"><Select value={filter.kind} empty="Все виды" options={products} onChange={(v) => change('kind', v)} /></div>
            <div className="grow"><Select value={filter.level} empty="Все уровни" options={budgets} onChange={(v) => change('level', v)} /></div>
            <input className="grow" type="number" min="0" placeholder="Цена до…" aria-label="Цена до" value={filter.maxPrice} onChange={(e) => change('maxPrice', e.target.value)} />
          </div>
          <div className="table-wrap"><table>
            <thead><tr><th>Название</th><th>Вид</th><th>Уровень</th><th>Размер, м</th><th className="num">Цена</th>{isAdmin && <th />}</tr></thead>
            <tbody>
              {result?.data.map((p) => (
                <tr key={p.id}>
                  <td><span className="swatch" style={{ background: p.color }} />{p.name}</td>
                  <td>{products[p.kind]}</td><td>{budgets[p.level]}</td>
                  <td>{p.width} × {p.depth} × {p.height}</td>
                  <td className="num">{money(p.price)}</td>
                  {isAdmin && <td className="num">
                    <button className="link" onClick={() => { setForm(p); setEditId(p.id) }}>Изменить</button>{' / '}
                    <button className="link red" onClick={() => remove(p)}>Удалить</button>
                  </td>}
                </tr>
              ))}
            </tbody>
          </table></div>
          {result && <Pager page={result.page} totalPages={result.totalPages} onChange={(page) => setFilter({ ...filter, page })} />}
        </Card>

        {isAdmin && (
          <Card title={editId ? 'Изменить мебель' : 'Новая мебель'}>
            <form onSubmit={save}>
              <div className="row">
                <div className="grow"><Field label="Вид"><Select value={form.kind} options={products} onChange={(kind) => setForm({ ...form, kind })} /></Field></div>
                <div className="grow"><Field label="Название"><input required maxLength={80} value={form.name} onChange={set('name')} /></Field></div>
                <div className="grow"><Field label="Уровень"><Select value={form.level} options={budgets} onChange={(level) => setForm({ ...form, level })} /></Field></div>
                <div className="grow"><Field label="Ширина, м"><input type="number" step="0.01" min="0.1" max="5" value={form.width} onChange={set('width')} /></Field></div>
                <div className="grow"><Field label="Глубина, м"><input type="number" step="0.01" min="0.1" max="5" value={form.depth} onChange={set('depth')} /></Field></div>
                <div className="grow"><Field label="Высота, м"><input type="number" step="0.01" min="0.01" max="3" value={form.height} onChange={set('height')} /></Field></div>
                <div className="grow"><Field label="Цвет"><input type="color" value={form.color} onChange={set('color')} /></Field></div>
                <div className="grow"><Field label="Цена"><input type="number" min="0" max="1000000" value={form.price} onChange={set('price')} /></Field></div>
              </div>
              <div className="row">
                <button>{editId ? 'Сохранить' : 'Добавить'}</button>
                {editId && <button type="button" className="ghost" onClick={reset}>Отмена</button>}
              </div>
            </form>
          </Card>
        )}

        {isAdmin && (
          <Card title="Цена стройки за 1 м², сомони">
            <form onSubmit={saveBuildPrices}>
              <div className="row">
                {buildPrices.map((p) => (
                  <div className="grow" key={p.level}><Field label={budgets[p.level]}>
                    <input type="number" required min="100" max="100000" value={p.price} onChange={(e) => setBuildPrices(buildPrices.map((x) => (x.level === p.level ? { ...x, price: e.target.value } : x)))} />
                  </Field></div>
                ))}
              </div>
              <p className="muted">Для квартиры (только ремонт) считается 35% этой цены.</p>
              <button>Сохранить</button>
            </form>
          </Card>
        )}

        {isAdmin && (
          <Card title={materialId ? 'Изменить материал' : 'Новый материал'}>
            <form onSubmit={saveMaterial}>
              <div className="row">
                <div className="grow"><Field label="Тип"><Select value={material.surface} options={surfaces} onChange={(surface) => setMaterial({ ...material, surface })} /></Field></div>
                <div className="grow"><Field label="Название"><input required maxLength={80} value={material.name} onChange={(e) => setMaterial({ ...material, name: e.target.value })} /></Field></div>
                <div className="grow"><Field label="Уровень"><Select value={material.level} options={budgets} onChange={(level) => setMaterial({ ...material, level })} /></Field></div>
                <div className="grow"><Field label="Цвет"><input type="color" value={material.color} onChange={(e) => setMaterial({ ...material, color: e.target.value })} /></Field></div>
                <div className="grow"><Field label="Цена / м²"><input type="number" required min="0" max="1000000" value={material.pricePerM2} onChange={(e) => setMaterial({ ...material, pricePerM2: e.target.value })} /></Field></div>
              </div>
              <div className="row">
                <button>{materialId ? 'Сохранить' : 'Добавить'}</button>
                {materialId && <button type="button" className="ghost" onClick={resetMaterial}>Отмена</button>}
              </div>
            </form>
          </Card>
        )}

        <div className="two">
          <Card title="Материалы">
            <div className="table-wrap"><table>
              <thead><tr><th>Название</th><th>Тип</th><th>Уровень</th><th className="num">Цена / м²</th>{isAdmin && <th />}</tr></thead>
              <tbody>{materials.map((m) => (
                <tr key={m.id}><td><span className="swatch" style={{ background: m.color }} />{m.name}</td><td>{surfaces[m.surface]}</td><td>{budgets[m.level]}</td><td className="num">{money(m.pricePerM2)}</td>
                  {isAdmin && <td className="num">
                    <button className="link" onClick={() => { setMaterial(m); setMaterialId(m.id) }}>Изменить</button>{' / '}
                    <button className="link red" onClick={() => removeMaterial(m)}>Удалить</button>
                  </td>}
                </tr>
              ))}</tbody>
            </table></div>
          </Card>
          <Card title="Стили">
            <table><tbody>{themes.map((t) => (
              <tr key={t.code}><td>{t.name}</td><td className="num">{[t.wallColor, t.accentColor, t.woodColor].map((c, i) => <span key={i} className="swatch" style={{ background: c }} />)}</td></tr>
            ))}</tbody></table>
          </Card>
        </div>
      </div>
    </>
  )
}
