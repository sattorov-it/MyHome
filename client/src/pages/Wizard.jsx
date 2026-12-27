import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../api.js'
import { budgets, kinds, rooms, sides } from '../text.js'
import { Box, Field, Head, Segments, Select, useToast } from '../ui.jsx'

const start = {
  name: '', kind: 'Land', areaM2: 600, plotRatio: 1.5, facade: 'South', budget: 'Standard',
  pool: false, garage: false, terrace: false, rooms: { Bedroom: 2, Bathroom: 1 }
}
const family = { couples: 'Супружеские пары', singleAdults: 'Одинокие взрослые', children: 'Дети', elders: 'Пожилые' }
const steps = ['Участок', 'Комнаты', 'Проверка']

export default function Wizard() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [step, setStep] = useState(0)
  const [form, setForm] = useState(start)
  const [text, setText] = useState('')
  const [people, setPeople] = useState({ couples: 1, singleAdults: 0, children: 2, elders: 0, manyGuests: false, worksAtHome: false })
  const [advice, setAdvice] = useState(null)
  const set = (name, value) => setForm((f) => ({ ...f, [name]: value }))
  const fail = (e) => toast(e.message, true)

  useEffect(() => {
    setStep(0)
    if (id) api.home(id).then(setForm).catch(fail)
    else setForm(start)
  }, [id])

  async function understand() {
    try {
      const wish = await api.understand(text)
      setForm((f) => ({
        ...f, kind: wish.kind || f.kind, areaM2: wish.areaM2 || f.areaM2,
        rooms: Object.keys(wish.rooms).length ? wish.rooms : f.rooms,
        pool: wish.pool, garage: wish.garage, terrace: wish.terrace
      }))
      toast('Понял. Проверьте поля')
    } catch (e) {
      fail(e)
    }
  }

  const count = (kind, change) => set('rooms', { ...form.rooms, [kind]: Math.max(0, Math.min(10, (form.rooms[kind] || 0) + change)) })

  async function save(e) {
    e.preventDefault()
    if (step < 2) return setStep(step + 1)
    if (id && form.variantCount && !window.confirm('Старые планы будут удалены. Продолжить?')) return
    const land = form.kind === 'Land'
    const dto = {
      name: form.name, kind: form.kind, areaM2: Number(form.areaM2), plotRatio: Number(form.plotRatio), facade: form.facade, budget: form.budget,
      pool: land && form.pool, garage: land && form.garage, terrace: land && form.terrace,
      rooms: Object.fromEntries(Object.entries(form.rooms).filter(([, n]) => n > 0))
    }
    try {
      const home = id ? await api.updateHome(id, dto) : await api.addHome(dto)
      navigate(`/projects/${home.id}`)
    } catch (error) {
      fail(error)
    }
  }

  return (
    <>
      <Head over={`Шаг ${step + 1} из 3`} title={id ? 'Изменить проект' : 'Новый проект'} />
      <ol className="steps">{steps.map((s, i) => <li key={s} className={i <= step ? 'on' : ''}>{s}</li>)}</ol>
      <form onSubmit={save} className="wizard">
        {step === 0 && <>
          <Box title="✦ Опишите словами">
            <div className="row">
              <input className="grow" aria-label="Пожелания" placeholder="6 соток, бассейн, гараж, 3 спальни, 2 туалета" value={text} onChange={(e) => setText(e.target.value)} />
              <button type="button" disabled={!text.trim()} onClick={understand}>Заполнить</button>
            </div>
          </Box>
          <Box title="Участок">
            <Field label="Название"><input required maxLength={80} value={form.name} onChange={(e) => set('name', e.target.value)} /></Field>
            <Segments value={form.kind} onChange={(v) => set('kind', v)} options={kinds} />
            <div className="grid">
              <Field label="Площадь, м² (1 сотка = 100)"><input type="number" required min="20" max="10000" value={form.areaM2} onChange={(e) => set('areaM2', e.target.value)} /></Field>
              <Field label="Отношение длины к ширине"><input type="number" required min="0.5" max="4" step="0.1" value={form.plotRatio} onChange={(e) => set('plotRatio', e.target.value)} /></Field>
              <Field label="Вход смотрит на"><Select value={form.facade} options={sides} onChange={(v) => set('facade', v)} /></Field>
              <Field label="Бюджет"><Select value={form.budget} options={budgets} onChange={(v) => set('budget', v)} /></Field>
            </div>
            {form.kind === 'Land' && <div className="row">
              {[['pool', 'Бассейн'], ['garage', 'Гараж'], ['terrace', 'Терраса']].map(([key, label]) => (
                <label key={key} className={form[key] ? 'chip on' : 'chip'}><input type="checkbox" checked={form[key]} onChange={(e) => set(key, e.target.checked)} />{label}</label>
              ))}
            </div>}
          </Box>
        </>}

        {step === 1 && <>
          <Box title="Комнаты">
            <div className="rooms">
              {Object.entries(rooms).map(([kind, label]) => (
                <div key={kind} className={form.rooms[kind] ? 'on' : ''}>
                  <span>{label}</span>
                  <button type="button" className="soft small" aria-label={`${label}: меньше`} onClick={() => count(kind, -1)}>−</button>
                  <b>{form.rooms[kind] || 0}</b>
                  <button type="button" className="soft small" aria-label={`${label}: больше`} onClick={() => count(kind, 1)}>+</button>
                </div>
              ))}
            </div>
          </Box>
          <Box title="Совет по составу семьи">
            <div className="grid">
              {Object.entries(family).map(([key, label]) => (
                <Field key={key} label={label}><input type="number" min="0" max="15" value={people[key]} onChange={(e) => setPeople({ ...people, [key]: Number(e.target.value) })} /></Field>
              ))}
            </div>
            <div className="row">
              {[['manyGuests', 'Часто бывают гости'], ['worksAtHome', 'Работаю из дома']].map(([key, label]) => (
                <label key={key} className={people[key] ? 'chip on' : 'chip'}><input type="checkbox" checked={people[key]} onChange={(e) => setPeople({ ...people, [key]: e.target.checked })} />{label}</label>
              ))}
              <button type="button" className="soft" onClick={() => api.advice(people).then(setAdvice).catch(fail)}>Получить совет</button>
            </div>
            {advice && <div className="note">
              <ul>{advice.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
              <p>Нужно от {advice.minArea} м², лучше {advice.goodArea} м²</p>
              <button type="button" className="small" onClick={() => set('rooms', advice.rooms)}>Применить комнаты</button>
            </div>}
          </Box>
        </>}

        {step === 2 && <Box title={form.name}>
          <dl>
            <dt>Тип</dt><dd>{kinds[form.kind]}</dd>
            <dt>Площадь</dt><dd>{form.areaM2} м²</dd>
            <dt>Вход</dt><dd>{sides[form.facade]}</dd>
            <dt>Бюджет</dt><dd>{budgets[form.budget]}</dd>
            <dt>Комнаты</dt><dd>{Object.entries(form.rooms).filter(([, n]) => n > 0).map(([k, n]) => `${rooms[k]}: ${n}`).join(', ')}</dd>
          </dl>
        </Box>}

        <div className="row between">
          <button type="button" className="soft" disabled={step === 0} onClick={() => setStep(step - 1)}>← Назад</button>
          <button className="big">{step < 2 ? 'Дальше →' : 'Сохранить проект'}</button>
        </div>
      </form>
    </>
  )
}
