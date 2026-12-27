import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api.js'
import { Card, useToast } from '../ui.jsx'
import Walkthrough from '../plan/Walkthrough.jsx'
import PlanView from '../plan/PlanView.jsx'
import PlotMap from '../plan/PlotMap.jsx'

const tools = [
  ['architect','✦','AI House Architect','Планировка по площади и текстовым пожеланиям'],
  ['exterior','⌂','AI Exterior Design','Стиль фасада и подбор архитектурного образа'],
  ['walk','◉','Walkthrough','Прогулка внутри дома от первого лица'],
  ['floors','▦','Multi-floor Editor','Просмотр и организация этажей'],
  ['render','◈','Realistic Rendering','Материалы, освещение и визуализация'],
  ['furniture','▣','Smart Furniture','Автоматическое размещение мебели'],
  ['pdf','⇩','PDF Export','Печать плана и спецификации в PDF'],
  ['terrain','♧','Terrain Design','Участок, бассейн, гараж и терраса']
]

export default function AdvancedStudio() {
  const { id } = useParams(); const toast = useToast()
  const [home,setHome] = useState(null); const [plans,setPlans] = useState([]); const [planIndex,setPlanIndex] = useState(0)
  const [active,setActive] = useState('architect'); const [themes,setThemes] = useState([]); const [busy,setBusy] = useState(false)
  const [prompt,setPrompt] = useState(''); const [parsed,setParsed] = useState(null); const [floor,setFloor] = useState('all'); const [renderQuality,setRenderQuality] = useState('high')
  const plan = plans[planIndex]
  const floors = useMemo(()=>['all',...new Set((plan?.spaces || []).map(s=>s.floorId ?? 0))], [plan])
  useEffect(()=>{ api.home(id).then(setHome).catch(e=>toast(e.message,true)); api.plans(id).then(setPlans).catch(e=>toast(e.message,true)); api.themes().then(setThemes).catch(()=>{}) },[id])
  async function understand(){ try { setBusy(true); setParsed(await api.understand(prompt)); toast('Талаботҳо таҳлил шуданд. Барои сохтани варианти нав аз саҳифаи лоиҳа истифода баред.') } catch(e){toast(e.message,true)} finally{setBusy(false)} }
  async function furnish(){ try{setBusy(true); await api.furnish(plan.id); setPlans(await api.plans(id)); toast('Мебел ба нақша илова шуд')}catch(e){toast(e.message,true)}finally{setBusy(false)} }
  async function applyTheme(code){try{setBusy(true);await api.applyTheme(plan.id,code);setPlans(await api.plans(id));toast('Услуб татбиқ шуд')}catch(e){toast(e.message,true)}finally{setBusy(false)}}
  if(!home || !plans) return <div className="center">Загрузка проекта…</div>
  return <div className="advanced-studio">
    <div className="page-head"><div><div className="eyebrow">MYHOME / ADVANCED STUDIO</div><h1>{home.name} · Studio</h1><p className="muted">Расширенные инструменты проектирования</p></div><div className="row"><Link className="button ghost" to={`/homes/${id}`}>← К редактору</Link>{plan && <button onClick={()=>window.print()}>Экспорт / PDF</button>}</div></div>
    <div className="studio-layout"><aside className="studio-menu"><div className="studio-menu-title">ИНСТРУМЕНТЫ</div>{tools.map(([key,icon,title,desc])=><button key={key} className={active===key?'studio-tool active':'studio-tool'} onClick={()=>setActive(key)}><span className="studio-tool-icon">{icon}</span><span><b>{title}</b><small>{desc}</small></span></button>)}</aside>
    <section className="studio-content">
      {active==='architect' && <Card title="AI House Architect"><p className="muted">Опиши дом обычным языком. Система MyHome может разобрать площадь, комнаты и пожелания через существующий помощник.</p><textarea rows="4" value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Например: двухэтажный дом 180 м², 4 спальни, 2 санузла, большая кухня-гостиная, гараж и терраса…"/><button disabled={!prompt.trim()||busy} onClick={understand}>{busy?'Анализ…':'✦ Разобрать пожелания'}</button>{parsed&&<div className="parsed-result"><b>Распознанные параметры</b><pre>{JSON.stringify(parsed,null,2)}</pre><p className="muted">Проверь параметры и открой редактирование проекта, чтобы обновить исходные требования и сгенерировать варианты.</p><Link className="button" to={`/homes/${id}/edit`}>Открыть параметры дома</Link></div>}</Card>}
      {active==='exterior' && <Card title="AI Exterior Design"><p className="muted">Выбери архитектурную тему фасада. Применение темы использует существующий endpoint проекта; генерация новой AI-картинки фасада требует отдельного image-generation API.</p><div className="theme-grid">{themes.map(t=><button key={t.code} className="theme-card" onClick={()=>plan&&applyTheme(t.code)} disabled={!plan||busy}><span className="theme-swatch" style={{background:t.accentColor}}/><b>{t.name}</b><small>{t.code}</small></button>)}</div></Card>}
      {active==='walk' && (plan?<Walkthrough plan={plan}/>:<Card>Сначала создай планировку дома.</Card>)}
      {active==='floors' && <Card title="Multi-floor Editor"><p className="muted">Фильтр этажей по данным FloorId, если они уже заданы в плане.</p><div className="row">{floors.map(f=><button key={String(f)} className={String(floor)===String(f)?'':'ghost'} onClick={()=>setFloor(f)}>{f==='all'?'Все этажи':`Этаж ${Number(f)+1}`}</button>)}</div>{plan&&<div className="floor-summary">{(floor==='all'?plan.spaces:plan.spaces.filter(s=>(s.floorId??0)===floor)).map(s=><div key={s.id}><b>{s.name}</b><span>{s.width} × {s.depth} м · {(s.width*s.depth).toFixed(1)} м²</span></div>)}</div>}<p className="notice">Добавление новых этажей и лестниц требует расширения модели Variant/Space и API. Здесь отображаются этажи, уже присутствующие в данных.</p></Card>}
      {active==='render' && <Card title="Realistic Rendering"><p className="muted">Настройки качества сцены 3D. Перейди в основной редактор для вращения модели и выбора материалов комнат.</p><label className="field"><span>Качество отображения</span><select value={renderQuality} onChange={e=>setRenderQuality(e.target.value)}><option value="low">Быстрое</option><option value="high">Высокое</option><option value="ultra">Максимальное</option></select></label><div className="render-preview"><span>3D</span><b>{renderQuality==='ultra'?'Максимальное качество':renderQuality==='high'?'Высокое качество':'Быстрый режим'}</b><small>Свет · материалы · тени · камера</small></div><Link className="button" to={`/homes/${id}`}>Открыть 2D / 3D редактор</Link></Card>}
      {active==='furniture' && <Card title="Smart Furniture"><p className="muted">Автоматически подобрать и разместить мебель в комнатах на основе каталога проекта.</p><button disabled={!plan||busy} onClick={furnish}>{busy?'Размещение…':'✦ Автоматически расставить мебель'}</button><p className="notice">Используется существующий API POST /plans/{plan?.id}/furnish.</p></Card>}
      {active==='pdf' && <Card title="PDF Export"><p className="muted">Подготовь печатную версию плана, затем выбери «Сохранить как PDF» в системном диалоге печати браузера.</p><button onClick={()=>window.print()}>⇩ Печать / Сохранить PDF</button><div className="pdf-summary"><b>{home.name}</b><span>Площадь участка: {home.areaM2} м²</span><span>Вариант: {plan?.number ?? '—'}</span><span>Комнат: {plan?.spaces.length ?? 0}</span></div></Card>}
      {active==='terrain' && <Card title="Terrain Design"><p className="muted">Текущий план участка с домом, бассейном, гаражом и террасой.</p>{plan?<PlotMap plan={plan}/>:<p>Сначала создай планировку.</p>}<p className="notice">Редактирование элементов участка доступно в текущих исходных данных; добавление новых типов ландшафта требует расширения backend API.</p></Card>}
      {plan&&<div className="studio-plan"><div className="row"><b>Текущий вариант</b><div className="tabs">{plans.map((p,i)=><button key={p.id} className={i===planIndex?'on':''} onClick={()=>setPlanIndex(i)}>Вариант {p.number}</button>)}</div></div><PlanView plan={plan}/></div>}
    </section></div>
  </div>
}
