import { useEffect } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import Icon from './Icon.jsx'
import VoiceChat from './voice/VoiceChat.jsx'
import { useAuth } from './auth.jsx'
import { useOpenProject } from './openProject.js'

// Инструменты проекта: значок, название, адрес внутри проекта
const tools = [
  ['ai', 'AI Архитектор', '/studio?tool=architect'],
  ['plan', '2D План', '?view=2d'],
  ['cube', '3D Дизайн', '?view=3d'],
  ['facade', 'Экстерьер', '#exterior'],
  ['walk', 'Прогулка', '/studio?tool=walk'],
  ['sofa', 'Мебель', '?side=furniture'],
  ['tree', 'Ландшафт', '/studio?tool=terrain'],
  ['pdf', 'PDF Экспорт', '/studio?tool=pdf']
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
        <NavLink to="/" end><Icon name="home" />Главная</NavLink>
        <NavLink to="/projects"><Icon name="folder" />Мои проекты</NavLink>
        {tools.map(([icon, label, path]) => (
          <button key={path} className={current === path ? 'side-link active' : 'side-link'} onClick={() => openProject(path)}><Icon name={icon} />{label}</button>
        ))}
        <NavLink to="/catalog"><Icon name="catalog" />Каталог</NavLink>
        {user.role === 'Admin' && <NavLink to="/users"><Icon name="users" />Пользователи</NavLink>}
        <VoiceChat homeId={project} />
      </nav>
      <div className="side-user">
        <NavLink to="/profile"><Icon name="user" />{user.fullName}</NavLink>
        <button className="side-link" onClick={signOut}><Icon name="exit" />Выйти</button>
      </div>
    </aside>
  )
}
