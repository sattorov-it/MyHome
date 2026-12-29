import { tr } from '../i18n/index.js'
import { useEffect, useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { api } from '../api.js'
import { homeKinds } from '../labels.js'
import ChatPanel from '../plan/ChatPanel.jsx'
import CostPanel from '../plan/CostPanel.jsx'
import FurniturePanel from '../plan/FurniturePanel.jsx'
import PlanView from '../plan/PlanView.jsx'
import RoomPanel from '../plan/RoomPanel.jsx'
import VariantTabs from '../plan/VariantTabs.jsx'
import { groundOf, upperOf } from '../plan/floors.js'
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

// Маленькая комната в цветах стиля: стена, диван, стол и пол
function ThemePicture({ theme }) {
  return (
    <svg viewBox="0 0 120 70" aria-hidden="true">
      <rect width="120" height="70" fill={theme.wallColor} />
      <rect y="52" width="120" height="18" fill={theme.woodColor} />
      <rect x="14" y="10" width="30" height="22" rx="2" fill="#bfe0f5" stroke={theme.woodColor} strokeWidth="3" />
      <rect x="50" y="30" width="56" height="18" rx="6" fill={theme.accentColor} />
      <rect x="46" y="40" width="64" height="16" rx="5" fill={theme.accentColor} stroke="#0004" />
      <rect x="14" y="46" width="24" height="5" rx="2" fill={theme.woodColor} stroke="#0005" />
      <path d="M18 51v9M34 51v9M54 56v5M102 56v5" stroke="#0006" strokeWidth="3" />
    </svg>
  )
}

export default function PlanPage() {
  const { id } = useParams()
  const toast = useToast()
  const [home, setHome] = useState(null)
  const [plans, setPlans] = useState(null)
  const [index, setIndex] = useState(0)
  const [floor, setFloor] = useState(0)
  const [tab, setTab] = useState('design')
  const [params] = useSearchParams() // из меню слева: ?view=3d, ?side=furniture
  const { hash } = useLocation()
  const [side, setSide] = useState(params.get('side') || 'style') // вкладка справа от плана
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
    setHome(null); setPlans(null); setIndex(0); setFloor(0)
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

  // пункт меню «Экстерьер»: прокрутить к участку
  useEffect(() => {
    if (hash !== '#exterior') return
    // карточка участка загружается чуть позже страницы, поэтому ждём её
    const timer = setInterval(() => {
      const card = document.querySelector('.exterior')?.closest('.card')
      if (!card) return
      card.scrollIntoView()
      clearInterval(timer)
    }, 200)
    return () => clearInterval(timer)
  }, [hash])

  if (!home || !plans) return <div className="center">Загрузка…</div>

  const ground = groundOf(plans)
  const plan = ground[index] || ground[0]
  const upper = upperOf(plans, plan)
  const level = upper ? floor : 0
  const active = level === 1 ? upper : plan // этаж, который сейчас меняют
  const room = active?.spaces.find((s) => s.id === roomId)
  const item = active?.spaces.flatMap((s) => s.products).find((p) => p.id === itemId)

  // Выполняет действие и заново берёт планы с сервера
  async function run(work) {
    setBusy(true)
    try {
      await work()
      await reloadPlans()
    } catch (e) {
      fail(e)
    }
    setBusy(false)
  }

  async function generate() {
    if (ground.length && !window.confirm(tr('Текущие планы и мебель будут удалены. Продолжить?'))) return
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
  const chatPlan = ground.find((p) => p.id === home.chosenVariantId) || ground[0]

  return (
    <>
      <div className="page-head">
        <div><h1>{home.name}</h1><p className="muted">{homeKinds[home.kind]} · {home.areaM2} м²</p></div>
        <div className="row">
          {plan && <div className="tabs">
            {[['design', 'Дизайн'], ['cost', 'Цена']].map(([key, label]) => (
              <button key={key} className={tab === key ? 'on' : ''} onClick={() => setTab(key)}>{label}</button>
            ))}
          </div>}
          <Link className="button ghost" to={`/homes/${id}/edit`}>Изменить</Link>
          <button onClick={generate} disabled={busy}>{ground.length ? '↻ Новые планы' : 'Создать план'}</button>
        </div>
      </div>

      {!plan && <Card><div className="center">Планов пока нет. Нажмите «Создать план» — появится до 3 вариантов.</div></Card>}

      {plan && <>
        <VariantTabs plans={ground} index={index} chosenId={home.chosenVariantId} onSelect={(i) => { setIndex(i); setRoomId(null); setItemId(null) }} />

        {tab === 'design' && (
          <div className="workspace">
            <PlanView startView={params.get('view')} plan={plan} plans={plans} homeId={id} floor={level} onFloor={(n) => { setFloor(n); setRoomId(null); setItemId(null) }} roomId={roomId} itemId={itemId}
              onRoom={(r) => { setRoomId(r); setSide((s) => (s === 'style' ? 'room' : s)) }} onItem={(i) => { setItemId(i); if (i) setSide('furniture') }}
              onMove={(moved, x, y) => run(() => api.moveFurniture(active.id, moved.id, { x, y, rotation: moved.rotation, color: null }))} />
            <div className="stack" style={{ opacity: busy ? 0.6 : 1, pointerEvents: busy ? 'none' : 'auto' }}>
              <button className={plan.id === home.chosenVariantId ? 'ghost' : ''} disabled={plan.id === home.chosenVariantId} onClick={choose}>
                {plan.id === home.chosenVariantId ? '✓ Этот вариант выбран' : 'Выбрать этот вариант'}
              </button>
              <div className="tabs">
                {[['style', 'Стиль'], ['room', 'Комната'], ['furniture', 'Мебель'], ['chat', 'Помощник']].map(([key, label]) => (
                  <button key={key} className={side === key ? 'on' : ''} onClick={() => setSide(key)}>{label}</button>
                ))}
              </div>
              {side === 'style' && (
                <Card title="Стиль">
                  <div className="themes">
                    {themes.map((t) => (
                      <button key={t.code} className={plan.theme === t.name ? 'theme on' : 'theme'} onClick={() => run(() => api.applyTheme(plan.id, t.code))}>
                        <ThemePicture theme={t} />
                        <span>{t.name}</span>
                      </button>
                    ))}
                  </div>
                </Card>
              )}
              {side === 'room' && <RoomPanel plan={active} room={room} materials={materials} run={run} />}
              {side === 'furniture' && <FurniturePanel plan={active} room={room} item={item} catalog={catalog} run={run} />}
              {side === 'chat' && <>
                <ChatPanel homeId={id} onChanged={async () => { await reloadPlans(); setIndex(ground.indexOf(chatPlan)) }} />
                <p className="muted">Чат меняет вариант {chatPlan.number}.</p>
              </>}
            </div>
          </div>
        )}
        {tab === 'cost' && <div style={{ marginTop: 16 }}><CostPanel plan={plan} /></div>}
      </>}
    </>
  )
}
