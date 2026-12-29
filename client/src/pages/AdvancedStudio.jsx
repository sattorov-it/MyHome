import { floorsOf, groundOf, upperOf } from '../plan/floors.js'
import PlotCard from '../plan/PlotCard.jsx'
import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { api } from '../api.js'
import { Card, useToast } from '../ui.jsx'
import Walkthrough from '../plan/Walkthrough.jsx'
import PlanView from '../plan/PlanView.jsx'
import MultiFloor from '../plan/MultiFloor.jsx'
import PrintSheet from '../plan/PrintSheet.jsx'
import { homeKinds, outdoor, rooms } from '../labels.js'

// Распознанные пожелания по-русски
function describe(wish) {
  const lines = []
  if (wish.kind) lines.push('Вид: ' + homeKinds[wish.kind])
  if (wish.areaM2) lines.push('Площадь: ' + wish.areaM2 + ' м²')
  for (const [kind, count] of Object.entries(wish.rooms || {})) lines.push(rooms[kind] + ': ' + count)
  if (wish.pool) lines.push(outdoor.Pool)
  if (wish.garage) lines.push(outdoor.Garage)
  if (wish.terrace) lines.push(outdoor.Terrace)
  return lines.join('\n') || 'Ничего не распознано'
}

const tools = [
  ['architect','✦','ИИ-архитектор','Планировка по площади и текстовым пожеланиям'],
  ['walk','◉','Прогулка по дому','Прогулка внутри дома от первого лица'],
  ['floors','▦','Этажи','Несколько этажей и дом в 3D'],
  ['furniture','▣','Умная мебель','Автоматическое размещение мебели'],
  ['pdf','⇩','Экспорт в PDF','Печать плана и спецификации в PDF'],
  ['terrain','♧','Дизайн участка','Участок, бассейн, гараж и терраса']
]

export default function AdvancedStudio() {
  const { id } = useParams(); const toast = useToast()
  const [home,setHome] = useState(null); const [plans,setPlans] = useState([]); const [planIndex,setPlanIndex] = useState(0)
  const [params,setParams] = useSearchParams(); const active = params.get('tool') || 'architect'; const setActive = (tool) => setParams({ tool }, { replace: true }); const [busy,setBusy] = useState(false)
  const [prompt,setPrompt] = useState(''); const [parsed,setParsed] = useState(null)
  const ground = groundOf(plans); const plan = ground[planIndex]
  useEffect(()=>{ api.home(id).then(setHome).catch(e=>toast(e.message,true)); api.plans(id).then(setPlans).catch(e=>toast(e.message,true)); },[id])
  useEffect(()=>{ const reload=()=>{ setPlanIndex(0); api.plans(id).then(setPlans).catch(e=>toast(e.message,true)) }; window.addEventListener('myhome:changed',reload); return ()=>window.removeEventListener('myhome:changed',reload) },[id])
  async function understand(){ try { setBusy(true); setParsed(await api.understand(prompt)); toast('Пожелания разобраны. Новый вариант создаётся на странице проекта.') } catch(e){toast(e.message,true)} finally{setBusy(false)} }
  async function furnish(){ try{setBusy(true); await api.furnish(plan.id); setPlans(await api.plans(id)); toast('Мебель добавлена в план')}catch(e){toast(e.message,true)}finally{setBusy(false)} }
  if(!home || !plans) return <div className="center">Загрузка проекта…</div>
  return <div className="advanced-studio">
    <div className="page-head"><div><div className="eyebrow">MYHOME / РАСШИРЕННАЯ СТУДИЯ</div><h1>{home.name} · Студия</h1><p className="muted">Расширенные инструменты проектирования</p></div><div className="row"><Link className="button ghost" to={`/homes/${id}`}>← К редактору</Link>{plan && <button onClick={()=>window.print()}>Экспорт / PDF</button>}</div></div>
    {plan && <PrintSheet home={home} plan={plan} upper={upperOf(plans, plan)} />}
    <div className="studio-layout"><aside className="studio-menu"><div className="studio-menu-title">ИНСТРУМЕНТЫ</div>{tools.map(([key,icon,title,desc])=><button key={key} className={active===key?'studio-tool active':'studio-tool'} onClick={()=>setActive(key)}><span className="studio-tool-icon">{icon}</span><span><b>{title}</b><small>{desc}</small></span></button>)}</aside>
    <section className="studio-content">
      {active==='architect' && <Card title="ИИ-архитектор"><p className="muted">Опиши дом обычным языком. Система MyHome может разобрать площадь, комнаты и пожелания через существующий помощник.</p><textarea rows="4" value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Например: двухэтажный дом 180 м², 4 спальни, 2 санузла, большая кухня-гостиная, гараж и терраса…"/><button disabled={!prompt.trim()||busy} onClick={understand}>{busy?'Анализ…':'✦ Разобрать пожелания'}</button>{parsed&&<div className="parsed-result"><b>Распознанные параметры</b><pre>{describe(parsed)}</pre><p className="muted">Проверь параметры и открой редактирование проекта, чтобы обновить исходные требования и сгенерировать варианты.</p><Link className="button" to={`/homes/${id}/edit`}>Открыть параметры дома</Link></div>}</Card>}
      {active==='walk' && (plan?<Walkthrough floors={floorsOf(plans,plan)}/>:<Card>Сначала создай планировку дома.</Card>)}
      {active==='floors' && <MultiFloor homeId={id} plans={plans} plan={plan}/>}
      {active==='furniture' && <Card title="Умная мебель"><p className="muted">Автоматически подобрать и разместить мебель в комнатах на основе каталога проекта.</p><button disabled={!plan||busy} onClick={furnish}>{busy?'Размещение…':'✦ Автоматически расставить мебель'}</button></Card>}
      {active==='pdf' && <Card title="Экспорт в PDF"><p className="muted">Подготовь печатную версию плана, затем выбери «Сохранить как PDF» в системном диалоге печати браузера.</p><button onClick={()=>window.print()}>⇩ Печать / Сохранить PDF</button><div className="pdf-summary"><b>{home.name}</b><span>Площадь участка: {home.areaM2} м²</span><span>Вариант: {plan?.number ?? '—'}</span><span>Комнат: {plan?.spaces.length ?? 0}</span></div></Card>}
      {active==='terrain' && <Card title="Дизайн участка"><p className="muted">Текущий план участка с домом, бассейном, гаражом и террасой.</p>{plan?<PlotCard plan={plan} homeId={id} floors={floorsOf(plans,plan).length}/>:<p>Сначала создай планировку.</p>}<p className="notice">Бассейн, гараж и террасу можно включить на странице «Изменить проект».</p></Card>}
      {plan&&active!=='floors'&&active!=='terrain'&&<div className="studio-plan"><div className="row"><b>Текущий вариант</b><div className="tabs">{ground.map((p,i)=><button key={p.id} className={i===planIndex?'on':''} onClick={()=>setPlanIndex(i)}>Вариант {p.number}</button>)}</div></div><PlanView plan={plan} plans={plans} homeId={id}/></div>}
    </section></div>
  </div>
}
