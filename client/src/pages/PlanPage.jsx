import { tr } from '../i18n/index.js'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api.js'
import { homeKinds } from '../labels.js'
import ChatPanel from '../plan/ChatPanel.jsx'
import CostPanel from '../plan/CostPanel.jsx'
import FurniturePanel from '../plan/FurniturePanel.jsx'
import PlanView from '../plan/PlanView.jsx'
import RoomPanel from '../plan/RoomPanel.jsx'
import VariantTabs from '../plan/VariantTabs.jsx'
import VotesPanel from '../plan/VotesPanel.jsx'
import { Card, useToast } from '../ui.jsx'

// Вся мебель каталога (страница за страницей)
async function loadCatalog() {
  const all = []
  for (let page = 1; ; page++) {
    const result = await api.products({ page, pageSize: 100 })
    all.push(...result.data)
    if (page >= result.totalPages) return all
  }
}

export default function PlanPage() {
  const { id } = useParams()
  const toast = useToast()
  const [home, setHome] = useState(null)
  const [plans, setPlans] = useState(null)
  const [index, setIndex] = useState(0)
  const [tab, setTab] = useState('design')
  const [roomId, setRoomId] = useState(null)
  const [itemId, setItemId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [catalog, setCatalog] = useState([])
  const [materials, setMaterials] = useState([])
  const [themes, setThemes] = useState([])
  const fail = (e) => toast(e.message, true)

  const reloadHome = () => api.home(id).then(setHome)
  const reloadPlans = () => api.plans(id).then(setPlans)

  useEffect(() => {
    setHome(null); setPlans(null); setIndex(0)
    reloadHome().catch(fail)
    reloadPlans().catch(fail)
    loadCatalog().then(setCatalog).catch(fail)
    api.materials().then(setMaterials).catch(fail)
    api.themes().then(setThemes).catch(fail)
  }, [id])

  // после команды голосом берём всё с сервера заново
  useEffect(() => {
    const reload = () => { reloadHome().catch(fail); reloadPlans().catch(fail) }
    window.addEventListener('myhome:changed', reload)
    return () => window.removeEventListener('myhome:changed', reload)
  }, [id])

  if (!home || !plans) return <div className="center">Загрузка…</div>

  const plan = plans[index] || plans[0]
  const room = plan?.spaces.find((s) => s.id === roomId)
  const item = plan?.spaces.flatMap((s) => s.products).find((p) => p.id === itemId)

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
    if (plans.length && !window.confirm(tr('Текущие планы и мебель будут удалены. Продолжить?'))) return
    setBusy(true)
    try {
      setPlans(await api.generatePlans(id))
      setIndex(0)
      await reloadHome()
    } catch (e) {
      fail(e)
    }
    setBusy(false)
  }

  async function choose() {
    try {
      await api.choosePlan(plan.id)
      await reloadHome()
      toast(`Выбран вариант ${plan.number}`)
    } catch (e) {
      fail(e)
    }
  }

  // Чат работает с выбранным вариантом (если его нет — с первым)
  const chatPlan = plans.find((p) => p.id === home.chosenVariantId) || plans[0]

  return (
    <>
      <div className="page-head">
        <div><h1>{home.name}</h1><p className="muted">{homeKinds[home.kind]} · {home.areaM2} м²</p></div>
        <div className="row">
          {plan && <div className="tabs">
            {[['design', 'Дизайн'], ['cost', 'Цена'], ['votes', 'Голосование']].map(([key, label]) => (
              <button key={key} className={tab === key ? 'on' : ''} onClick={() => setTab(key)}>{label}</button>
            ))}
          </div>}
          <Link className="button ghost" to={`/homes/${id}/edit`}>Изменить</Link>
          <button onClick={generate} disabled={busy}>{plans.length ? '↻ Новые планы' : 'Создать план'}</button>
        </div>
      </div>

      {!plan && <Card><div className="center">Планов пока нет. Нажмите «Создать план» — появится до 3 вариантов.</div></Card>}

      {plan && <>
        <VariantTabs plans={plans} index={index} chosenId={home.chosenVariantId} onSelect={(i) => { setIndex(i); setRoomId(null); setItemId(null) }} />

        {tab === 'design' && (
          <div className="workspace">
            <PlanView plan={plan} plans={plans} homeId={id} roomId={roomId} itemId={itemId} onRoom={setRoomId} onItem={setItemId}
              onMove={(moved, x, y) => run(() => api.moveFurniture(plan.id, moved.id, { x, y, rotation: moved.rotation, color: null }))} />
            <div className="stack" style={{ opacity: busy ? 0.6 : 1, pointerEvents: busy ? 'none' : 'auto' }}>
              <button className={plan.id === home.chosenVariantId ? 'ghost' : ''} disabled={plan.id === home.chosenVariantId} onClick={choose}>
                {plan.id === home.chosenVariantId ? '✓ Этот вариант выбран' : 'Выбрать этот вариант'}
              </button>
              <Card title="Стиль">
                <div className="row">
                  {themes.map((t) => (
                    <button key={t.code} className={plan.theme === t.name ? 'small' : 'ghost small'} onClick={() => run(() => api.applyTheme(plan.id, t.code))}>
                      <span className="swatch" style={{ background: t.accentColor }} />{t.name}
                    </button>
                  ))}
                </div>
              </Card>
              <RoomPanel plan={plan} room={room} materials={materials} run={run} />
              <FurniturePanel plan={plan} room={room} item={item} catalog={catalog} run={run} />
              <ChatPanel homeId={id} onChanged={async () => { await reloadPlans(); setIndex(plans.indexOf(chatPlan)) }} />
              <p className="muted">Чат меняет вариант {chatPlan.number}.</p>
            </div>
          </div>
        )}
        {tab === 'cost' && <div style={{ marginTop: 16 }}><CostPanel plan={plan} /></div>}
        {tab === 'votes' && <div style={{ marginTop: 16 }}><VotesPanel home={home} onChanged={reloadHome} /></div>}
      </>}
    </>
  )
}
