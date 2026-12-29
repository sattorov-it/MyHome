import { useEffect } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from './auth.jsx'
import { useOpenProject } from './openProject.js'

// Инструменты проекта: значок, название, адрес внутри проекта
const tools = [
  ['✦', 'AI Архитектор', '/studio?tool=architect'],
  ['▦', '2D План', '?view=2d'],
  ['⬢', '3D Дизайн', '?view=3d'],
  ['⌂', 'Экстерьер', '#exterior'],
  ['▷', 'Прогулка', '/studio?tool=walk'],
  ['▣', 'Мебель', '?side=furniture'],
  ['♧', 'Ландшафт', '/studio?tool=terrain'],
  ['⇩', 'PDF Экспорт', '/studio?tool=pdf']
]

export default function Sidebar() {
  const { user, signOut } = useAuth()
  const { pathname, search, hash } = useLocation()
  const openProject = useOpenProject()
  const project = pathname.match(/^\/homes\/(\d+)/)?.[1]
  // какой инструмент сейчас открыт
  const current = !project || pathname.endsWith('/edit') ? '' : pathname.endsWith('/studio') ? '/studio' + (search || '?tool=architect') : hash || search || '?view=2d'

  useEffect(() => {
    try { if (project) localStorage.setItem('lastProject', project) } catch { /* браузер запретил память */ }
  }, [project])

  return (
    <aside className="side">
      <NavLink to="/" className="logo">⌂ MyHome</NavLink>
      <nav>
        <NavLink to="/" end><i>⌂</i>Главная</NavLink>
        <NavLink to="/projects"><i>▤</i>Мои проекты</NavLink>
        {tools.map(([icon, label, path]) => (
          <button key={path} className={current === path ? 'side-link active' : 'side-link'} onClick={() => openProject(path)}><i>{icon}</i>{label}</button>
        ))}
        <NavLink to="/catalog"><i>≡</i>Каталог</NavLink>
        {user.role === 'Admin' && <NavLink to="/users"><i>☺</i>Пользователи</NavLink>}
      </nav>
      <div className="side-user">
        <NavLink to="/profile"><i>●</i>{user.fullName}</NavLink>
        <button className="side-link" onClick={signOut}><i>↩</i>Выйти</button>
      </div>
    </aside>
  )
}
