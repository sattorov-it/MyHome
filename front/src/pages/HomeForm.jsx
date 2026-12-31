import { tr } from '../i18n/index.js'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../api.js'
import { budgets, homeKinds, rooms, sides } from '../labels.js'
import { Card, Field, Select, useToast } from '../ui.jsx'

const start = {
  name: '', kind: 'Land', areaM2: 600, plotRatio: 1.5, facade: 'South', budget: 'Standard',
  pool: false, garage: false, terrace: false, rooms: { Bedroom: 2, Bathroom: 1 }
}
const family = { couples: 1, singleAdults: 0, children: 2, elders: 0, manyGuests: false, worksAtHome: false }
const familyLabels = { couples: 'Пары', singleAdults: 'Одинокие взрослые', children: 'Дети', elders: 'Пожилые' }

export default function HomeForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [form, setForm] = useState(start)
  const [text, setText] = useState('')
  const [people, setPeople] = useState(family)
  const [advice, setAdvice] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(null) // проект, каким он был до изменений
  const set = (name, value) => setForm((f) => ({ ...f, [name]: value }))

  useEffect(() => {
    if (!id) { setForm(start); return }
    api.home(id).then((home) => { setForm(home); setSaved(home) }).catch((e) => toast(e.message, true))
  }, [id])

  function setRoom(kind, count) {
    set('rooms', { ...form.rooms, [kind]: Math.max(0, Math.min(10, count)) })
  }

  async function understand() {
    try {
      const wish = await api.understand(text)
      setForm((f) => ({
        ...f,
        kind: wish.kind || f.kind,
        areaM2: wish.areaM2 || f.areaM2,
        rooms: Object.keys(wish.rooms).length ? wish.rooms : f.rooms,
        pool: wish.pool, garage: wish.garage, terrace: wish.terrace
      }))
      toast('Понял. Проверьте поля')
    } catch (e) {
      toast(e.message, true)
    }
  }

  async function askAdvice() {
    try {
      setAdvice(await api.familyAdvice(people))
    } catch (e) {
      toast(e.message, true)
    }
  }

  // название и бюджет планы не меняют, остальное строится заново
  function rebuilds(dto) {
    if (!saved) return true
    const list = (rooms) => Object.entries(rooms).filter(([, count]) => count > 0).sort().join()
    return ['kind', 'areaM2', 'plotRatio', 'facade', 'pool', 'garage', 'terrace'].some((key) => dto[key] !== saved[key]) || list(dto.rooms) !== list(saved.rooms)
  }

  async function save(e) {
    e.preventDefault()
    const land = form.kind === 'Land'
    const dto = {
      name: form.name, kind: form.kind, areaM2: Number(form.areaM2), plotRatio: Number(form.plotRatio),
      facade: form.facade, budget: form.budget,
      pool: land && form.pool, garage: land && form.garage, terrace: land && form.terrace,
      rooms: Object.fromEntries(Object.entries(form.rooms).filter(([, count]) => count > 0))
    }
    if (id && form.variantCount && rebuilds(dto) && !window.confirm(tr('Старые планы будут удалены. Продолжить?'))) return
    setSaving(true)
    try {
      const home = id ? await api.updateHome(id, dto) : await api.addHome(dto)
      navigate(`/homes/${home.id}`)
    } catch (error) {
      toast(error.message, true)
      setSaving(false)
    }
  }

  return (
    <>
      <div className="page-head"><h1>{id ? 'Изменить проект' : 'Новый проект'}</h1></div>
      <div className="two">
        <div className="stack">
          <Card title="Напишите текстом">
            <div className="row">
              <input className="grow" aria-label="Текст пожелания" placeholder="6 соток, бассейн, 3 спальни, 2 туалета" value={text} onChange={(e) => setText(e.target.value)} />
              <button type="button" disabled={!text.trim()} onClick={understand}>Разобрать</button>
            </div>
          </Card>
          <Card title="Семейный совет">
            <div className="row">
              {Object.entries(familyLabels).map(([key, label]) => (
                <div className="grow" key={key}>
                  <Field label={label}><input type="number" min="0" max="15" value={people[key]} onChange={(e) => setPeople({ ...people, [key]: Number(e.target.value) })} /></Field>
                </div>
              ))}
            </div>
            <div className="stack" style={{ gap: 8 }}>
              <label className="check"><input type="checkbox" checked={people.manyGuests} onChange={(e) => setPeople({ ...people, manyGuests: e.target.checked })} />Часто бывают гости</label>
              <label className="check"><input type="checkbox" checked={people.worksAtHome} onChange={(e) => setPeople({ ...people, worksAtHome: e.target.checked })} />Работаю из дома</label>
              <button type="button" className="ghost" onClick={askAdvice}>Получить совет</button>
              {advice && <>
                <ul style={{ paddingLeft: 18 }}>{advice.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
                <p className="muted">Нужная площадь: от {advice.minArea} м², лучше {advice.goodArea} м²</p>
                <button type="button" onClick={() => set('rooms', advice.rooms)}>Применить эти комнаты</button>
              </>}
            </div>
          </Card>
        </div>

        <Card title="Данные проекта">
          <form onSubmit={save}>
            <Field label="Название"><input required maxLength={80} value={form.name} onChange={(e) => set('name', e.target.value)} /></Field>
            <div className="two">
              <Field label="Вид"><Select value={form.kind} options={homeKinds} onChange={(v) => set('kind', v)} /></Field>
              <Field label="Площадь, м² (1 сотка = 100)"><input type="number" required min="20" max="10000" value={form.areaM2} onChange={(e) => set('areaM2', e.target.value)} /></Field>
              <Field label="Длина к ширине"><input type="number" required min="0.5" max="4" step="0.1" value={form.plotRatio} onChange={(e) => set('plotRatio', e.target.value)} /></Field>
              <Field label="Вход смотрит на"><Select value={form.facade} options={sides} onChange={(v) => set('facade', v)} /></Field>
              <Field label="Бюджет"><Select value={form.budget} options={budgets} onChange={(v) => set('budget', v)} /></Field>
            </div>
            {form.kind === 'Land' && (
              <div className="row" style={{ marginBottom: 14 }}>
                {[['pool', 'Бассейн'], ['garage', 'Гараж'], ['terrace', 'Терраса']].map(([key, label]) => (
                  <label className="check" key={key}><input type="checkbox" checked={form[key]} onChange={(e) => set(key, e.target.checked)} />{label}</label>
                ))}
              </div>
            )}
            <h3 style={{ margin: '8px 0' }}>Комнаты</h3>
            <table><tbody>
              {Object.entries(rooms).map(([kind, label]) => (
                <tr key={kind}>
                  <td>{label}</td>
                  <td className="num">
                    <button type="button" className="ghost small" aria-label={`${label}: меньше`} onClick={() => setRoom(kind, (form.rooms[kind] || 0) - 1)}>−</button>
                    <b style={{ display: 'inline-block', width: 34, textAlign: 'center' }}>{form.rooms[kind] || 0}</b>
                    <button type="button" className="ghost small" aria-label={`${label}: больше`} onClick={() => setRoom(kind, (form.rooms[kind] || 0) + 1)}>+</button>
                  </td>
                </tr>
              ))}
            </tbody></table>
            <button className="wide" style={{ marginTop: 16 }} disabled={saving}>{id ? 'Сохранить' : 'Создать проект'}</button>
          </form>
        </Card>
      </div>
    </>
  )
}
