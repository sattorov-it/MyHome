import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { api } from '../api.js'
import { homeKinds } from '../labels.js'
import PlanView from '../plan/PlanView.jsx'
import VariantTabs from '../plan/VariantTabs.jsx'
import { Card, Field, useToast } from '../ui.jsx'

// Саҳифаи хешовандон: бе қайдгирӣ мебинанд ва овоз медиҳанд
export default function Shared() {
  const { code } = useParams()
  const toast = useToast()
  const [home, setHome] = useState(null)
  const [error, setError] = useState('')
  const [index, setIndex] = useState(0)
  const [form, setForm] = useState({ voterName: '', stars: 5, comment: '' })

  useEffect(() => { api.shared(code).then(setHome).catch((e) => setError(e.message)) }, [code])

  if (error) return <div className="center">{error}</div>
  if (!home) return <div className="center">Боршавӣ…</div>
  const plan = home.variants[index]
  if (!plan) return <div className="center">Ҳоло план нест</div>

  async function vote(e) {
    e.preventDefault()
    try {
      await api.vote(code, { variantId: plan.id, ...form, comment: form.comment || null })
      toast('Овози шумо қабул шуд. Раҳмат!')
    } catch (err) {
      toast(err.message, true)
    }
  }

  return (
    <>
      <div className="page-head">
        <div><h1>{home.name}</h1><p className="muted">{homeKinds[home.kind]} · {home.areaM2} м²</p></div>
      </div>
      <VariantTabs plans={home.variants} index={index} onSelect={setIndex} />
      <div className="workspace">
        <PlanView plan={plan} />
        <Card title={`Овоз ба варианти ${plan.number}`}>
          <form onSubmit={vote}>
            <Field label="Номи шумо"><input required minLength={2} maxLength={40} value={form.voterName} onChange={(e) => setForm({ ...form, voterName: e.target.value })} /></Field>
            <Field label="Баҳо">
              <select value={form.stars} onChange={(e) => setForm({ ...form, stars: Number(e.target.value) })}>
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)}</option>)}
              </select>
            </Field>
            <Field label="Шарҳ"><textarea rows="3" maxLength={300} value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} /></Field>
            <button className="wide">Овоз додан</button>
          </form>
        </Card>
      </div>
    </>
  )
}
