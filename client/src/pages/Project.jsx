import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api.js'
import { kinds } from '../text.js'
import { Head, Segments, useToast } from '../ui.jsx'
import Viewer from '../scene/Viewer.jsx'
import Room from '../panels/Room.jsx'
import Furnish from '../panels/Furnish.jsx'
import Style from '../panels/Style.jsx'
import Assistant from '../panels/Assistant.jsx'
import Estimate from '../panels/Estimate.jsx'
import Family from '../panels/Family.jsx'

export default function Project() {
  const { id } = useParams()
  const toast = useToast()
  const [home, setHome] = useState(null)
  const [plans, setPlans] = useState(null)
  const [planId, setPlanId] = useState(null)
  const [section, setSection] = useState('design')
  const [tool, setTool] = useState('room')
  const [roomId, setRoomId] = useState(null)
  const [itemId, setItemId] = useState(null)
  const [busy, setBusy] = useState(false)
  const fail = (e) => toast(e.message, true)

  const loadHome = () => api.home(id).then(setHome)
  const loadPlans = () => api.plans(id).then(setPlans)

  useEffect(() => {
    setHome(null); setPlans(null); setPlanId(null)
    loadHome().catch(fail)
    loadPlans().catch(fail)
  }, [id])

  if (!home || !plans) return <div className="empty">Загрузка…</div>

  const plan = plans.find((p) => p.id === planId) || plans[0]
  const room = plan?.spaces.find((s) => s.id === roomId)
  const item = plan?.spaces.flatMap((s) => s.products).find((p) => p.id === itemId)
  // Помощник меняет выбранный вариант (если его нет — первый)
  const chatPlan = plans.find((p) => p.id === home.chosenVariantId) || plans[0]

  // Выполняет действие и заново берёт план с сервера
  async function run(work) {
    setBusy(true)
    try {
      await work()
      const fresh = await api.plan(plan.id)
      setPlans((list) => list.map((p) => (p.id === fresh.id ? fresh : p)))
    } catch (e) {
      fail(e)
    }
    setBusy(false)
  }

  async function generate() {
    if (plans.length && !window.confirm('Текущие планы и мебель будут удалены. Продолжить?')) return
    setBusy(true)
    try {
      setPlans(await api.generate(id))
      setPlanId(null)
      await loadHome()
    } catch (e) {
      fail(e)
    }
    setBusy(false)
  }

  async function choose() {
    await api.choose(plan.id).then(loadHome).then(() => toast(`Выбран вариант ${plan.number}`)).catch(fail)
  }

  const panels = {
    room: <Room plan={plan} room={room} run={run} />,
    furniture: <Furnish plan={plan} room={room} item={item} run={run} />,
    style: <Style plan={plan} run={run} />,
    chat: <Assistant homeId={id} number={chatPlan?.number} onChanged={async () => { await loadPlans(); setPlanId(chatPlan.id) }} />
  }

  return (
    <>
      <Head over={`${kinds[home.kind]} · ${home.areaM2} м²`} title={home.name}>
        {plan && <Segments value={section} onChange={setSection} options={{ design: 'Дизайн', estimate: 'Смета', family: 'Семья' }} />}
        <Link className="button soft" to={`/projects/${id}/edit`}>Изменить</Link>
        {plan && <button className="soft" onClick={() => window.print()}>PDF / Печать</button>}
        <button disabled={busy} onClick={generate}>{plans.length ? '↻ Новые планы' : 'Создать планы'}</button>
      </Head>

      {!plan && <div className="empty box">Планов пока нет. Нажмите «Создать планы» — появится до 3 вариантов.</div>}

      {plan && <>
        <div className="variants">
          {plans.map((p) => (
            <button key={p.id} className={p.id === plan.id ? 'variant on' : 'variant'} onClick={() => { setPlanId(p.id); setRoomId(null); setItemId(null) }}>
              <b>Вариант {p.number}{p.id === home.chosenVariantId ? ' ✓' : ''}</b>
              <span>{p.houseArea} м² · солнце {p.sunScore} · удобство {p.comfortScore}</span>
            </button>
          ))}
          <button className="soft" disabled={plan.id === home.chosenVariantId} onClick={choose}>{plan.id === home.chosenVariantId ? 'Выбран' : 'Выбрать этот'}</button>
        </div>

        {section === 'design' && (
          <div className="editor">
            <Viewer plan={plan} roomId={roomId} itemId={itemId} onRoom={setRoomId}
              onItem={(value) => { setItemId(value); setTool('furniture') }}
              onMove={(moved, x, y) => run(() => api.moveItem(plan.id, moved.id, { x, y, rotation: moved.rotation, color: null }))} />
            <aside className={busy ? 'inspector busy' : 'inspector'}>
              <Segments value={tool} onChange={setTool} options={{ room: 'Комната', furniture: 'Мебель', style: 'Стиль', chat: 'Помощник' }} />
              {panels[tool]}
            </aside>
          </div>
        )}
        {section === 'estimate' && <Estimate plan={plan} />}
        {section === 'family' && <Family home={home} onChanged={loadHome} />}
      </>}
    </>
  )
}
