import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { api } from '../api.js'
import { kinds } from '../text.js'
import { Box, Field, Head, useToast } from '../ui.jsx'
import Viewer from '../scene/Viewer.jsx'

// Страница для родственников: без регистрации смотрят и голосуют
export default function Shared() {
  const { code } = useParams()
  const toast = useToast()
  const [home, setHome] = useState(null)
  const [error, setError] = useState('')
  const [index, setIndex] = useState(0)
  const [form, setForm] = useState({ voterName: '', stars: 5, comment: '' })

  useEffect(() => { api.shared(code).then(setHome).catch((e) => setError(e.message)) }, [code])

  if (error) return <div className="empty">{error}</div>
  if (!home) return <div className="empty">Загрузка…</div>
  const plan = home.variants[index]
  if (!plan) return <div className="empty">Планов пока нет</div>

  async function vote(e) {
    e.preventDefault()
    try {
      await api.vote(code, { variantId: plan.id, ...form, comment: form.comment || null })
      toast('Ваш голос принят. Спасибо!')
    } catch (err) {
      toast(err.message, true)
    }
  }

  return (
    <main className="public">
      <Head over={`${kinds[home.kind]} · ${home.areaM2} м²`} title={home.name} />
      <div className="variants">
        {home.variants.map((p, i) => <button key={p.id} className={i === index ? 'variant on' : 'variant'} onClick={() => setIndex(i)}><b>Вариант {p.number}</b><span>{p.houseArea} м²</span></button>)}
      </div>
      <div className="editor">
        <Viewer plan={plan} />
        <Box title={`Голос за вариант ${plan.number}`}>
          <form onSubmit={vote}>
            <Field label="Ваше имя"><input required minLength={2} maxLength={40} value={form.voterName} onChange={(e) => setForm({ ...form, voterName: e.target.value })} /></Field>
            <div className="stars">{[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} aria-label={`Оценка ${n}`} className={n <= form.stars ? 'on' : ''} onClick={() => setForm({ ...form, stars: n })}>★</button>)}</div>
            <Field label="Комментарий"><textarea rows="3" maxLength={300} value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} /></Field>
            <button className="big">Проголосовать</button>
          </form>
        </Box>
      </div>
    </main>
  )
}
