import { floorsOf, groundOf, upperOf } from '../plan/floors.js'
import { Suspense, lazy, useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { api } from '../api.js'
import ProjectNav from '../ProjectNav.jsx'
import { Card, useToast } from '../ui.jsx'

// 3D загружается только когда нужно
const Walkthrough = lazy(() => import('../plan/Walkthrough.jsx'))
import PrintSheet from '../plan/PrintSheet.jsx'

export default function AdvancedStudio() {
  const { id } = useParams(); const toast = useToast()
  const [home,setHome] = useState(null); const [plans,setPlans] = useState([]); const [planIndex,setPlanIndex] = useState(0)
  const [params] = useSearchParams(); const active = params.get('tool') || 'walk'
  const ground = groundOf(plans); const plan = ground[planIndex]
  useEffect(()=>{ api.home(id).then(setHome).catch(e=>toast(e.message,true)); api.plans(id).then(setPlans).catch(e=>toast(e.message,true)); },[id])
  useEffect(()=>{ const reload=()=>{ setPlanIndex(0); api.plans(id).then(setPlans).catch(e=>toast(e.message,true)) }; window.addEventListener('myhome:changed',reload); return ()=>window.removeEventListener('myhome:changed',reload) },[id])
  if(!home || !plans) return <div className="center">Загрузка проекта…</div>
  return <div className="advanced-studio">
    <div className="page-head"><div><div className="eyebrow">MYHOME / РАСШИРЕННАЯ СТУДИЯ</div><h1>{home.name} · Студия</h1><p className="muted">Расширенные инструменты проектирования</p></div></div>
    <ProjectNav id={id} />
    {plan && <PrintSheet home={home} plan={plan} upper={upperOf(plans, plan)} />}
    <div className="studio-layout">
    <section className="studio-content">
      {active==='walk' && (plan?<Suspense fallback={<div className="center">Загрузка 3D…</div>}><Walkthrough floors={floorsOf(plans,plan)}/></Suspense>:<Card>Сначала создай планировку дома.</Card>)}
      {active==='pdf' && <Card title="Экспорт в PDF"><p className="muted">Подготовь печатную версию плана со сметой, затем выбери «Сохранить как PDF» в системном диалоге печати браузера.</p><button onClick={()=>window.print()}>⇩ Печать / Сохранить PDF</button><div className="pdf-summary"><b>{home.name}</b><span>Площадь участка: {home.areaM2} м²</span><span>Вариант: {plan?.number ?? '—'}</span><span>Комнат: {plan?.spaces.length ?? 0}</span></div></Card>}
      {plan&&ground.length>1&&<div className="studio-plan"><div className="row"><b>Текущий вариант</b><div className="tabs">{ground.map((p,i)=><button key={p.id} className={i===planIndex?'on':''} onClick={()=>setPlanIndex(i)}>Вариант {p.number}</button>)}</div></div></div>}
    </section></div>
  </div>
}
