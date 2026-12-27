import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { budgets, money, products, surfaces } from '../labels.js'
import { Card, Field, Pager, Select, useToast } from '../ui.jsx'

const empty = { kind: 'Sofa', name: '', level: 'Standard', width: 1, depth: 1, height: 1, color: '#8d6f4d', price: 100 }

export default function Catalog() {
  const isAdmin = useAuth().user.role === 'Admin'
  const toast = useToast()
  const [filter, setFilter] = useState({ kind: '', level: '', maxPrice: '', page: 1, pageSize: 12 })
  const [result, setResult] = useState(null)
  const [materials, setMaterials] = useState([])
  const [themes, setThemes] = useState([])
  const [form, setForm] = useState(empty)
  const [editId, setEditId] = useState(null)
  const change = (name, value) => setFilter({ ...filter, [name]: value, page: 1 })
  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value })
  const fail = (e) => toast(e.message, true)

  const load = () => api.products(filter).then(setResult).catch(fail)
  useEffect(() => { load() }, [filter])
  useEffect(() => {
    api.materials().then(setMaterials).catch(fail)
    api.themes().then(setThemes).catch(fail)
  }, [])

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
      toast('Нигоҳ дошта шуд')
      reset()
      load()
    } catch (error) {
      fail(error)
    }
  }

  async function remove(product) {
    if (!window.confirm(`«${product.name}» нест карда шавад?`)) return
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
        <Card title="Мебел">
          <div className="row" style={{ marginBottom: 8 }}>
            <div className="grow"><Select value={filter.kind} empty="Ҳамаи навъҳо" options={products} onChange={(v) => change('kind', v)} /></div>
            <div className="grow"><Select value={filter.level} empty="Ҳамаи дараҷаҳо" options={budgets} onChange={(v) => change('level', v)} /></div>
            <input className="grow" type="number" min="0" placeholder="Нархи то…" aria-label="Нархи то" value={filter.maxPrice} onChange={(e) => change('maxPrice', e.target.value)} />
          </div>
          <div className="table-wrap"><table>
            <thead><tr><th>Ном</th><th>Навъ</th><th>Дараҷа</th><th>Андоза, м</th><th className="num">Нарх</th>{isAdmin && <th />}</tr></thead>
            <tbody>
              {result?.data.map((p) => (
                <tr key={p.id}>
                  <td><span className="swatch" style={{ background: p.color }} />{p.name}</td>
                  <td>{products[p.kind]}</td><td>{budgets[p.level]}</td>
                  <td>{p.width} × {p.depth} × {p.height}</td>
                  <td className="num">{money(p.price)}</td>
                  {isAdmin && <td className="num">
                    <button className="ghost small" onClick={() => { setForm(p); setEditId(p.id) }}>Таҳрир</button>{' '}
                    <button className="danger small" onClick={() => remove(p)}>Нест</button>
                  </td>}
                </tr>
              ))}
            </tbody>
          </table></div>
          {result && <Pager page={result.page} totalPages={result.totalPages} onChange={(page) => setFilter({ ...filter, page })} />}
        </Card>

        {isAdmin && (
          <Card title={editId ? 'Таҳрири мебел' : 'Мебели нав'}>
            <form onSubmit={save}>
              <div className="row">
                <div className="grow"><Field label="Навъ"><Select value={form.kind} options={products} onChange={(kind) => setForm({ ...form, kind })} /></Field></div>
                <div className="grow"><Field label="Ном"><input required maxLength={80} value={form.name} onChange={set('name')} /></Field></div>
                <div className="grow"><Field label="Дараҷа"><Select value={form.level} options={budgets} onChange={(level) => setForm({ ...form, level })} /></Field></div>
                <div className="grow"><Field label="Бар, м"><input type="number" step="0.01" min="0.1" max="5" value={form.width} onChange={set('width')} /></Field></div>
                <div className="grow"><Field label="Чуқурӣ, м"><input type="number" step="0.01" min="0.1" max="5" value={form.depth} onChange={set('depth')} /></Field></div>
                <div className="grow"><Field label="Баландӣ, м"><input type="number" step="0.01" min="0.01" max="3" value={form.height} onChange={set('height')} /></Field></div>
                <div className="grow"><Field label="Ранг"><input type="color" value={form.color} onChange={set('color')} /></Field></div>
                <div className="grow"><Field label="Нарх"><input type="number" min="0" max="1000000" value={form.price} onChange={set('price')} /></Field></div>
              </div>
              <div className="row">
                <button>{editId ? 'Нигоҳ доштан' : 'Илова кардан'}</button>
                {editId && <button type="button" className="ghost" onClick={reset}>Бекор кардан</button>}
              </div>
            </form>
          </Card>
        )}

        <div className="two">
          <Card title="Маводҳо">
            <div className="table-wrap"><table>
              <thead><tr><th>Ном</th><th>Намуд</th><th>Дараҷа</th><th className="num">Нарх / м²</th></tr></thead>
              <tbody>{materials.map((m) => (
                <tr key={m.id}><td><span className="swatch" style={{ background: m.color }} />{m.name}</td><td>{surfaces[m.surface]}</td><td>{budgets[m.level]}</td><td className="num">{money(m.pricePerM2)}</td></tr>
              ))}</tbody>
            </table></div>
          </Card>
          <Card title="Услубҳо">
            <table><tbody>{themes.map((t) => (
              <tr key={t.code}><td>{t.name}</td><td className="num">{[t.wallColor, t.accentColor, t.woodColor].map((c, i) => <span key={i} className="swatch" style={{ background: c }} />)}</td></tr>
            ))}</tbody></table>
          </Card>
        </div>
      </div>
    </>
  )
}
