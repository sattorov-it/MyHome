import { useEffect } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import Icon from './Icon.jsx'
import VoiceChat from './voice/VoiceChat.jsx'
import { useAuth } from './auth.jsx'
import { useOpenProject } from './openProject.js'

export default function Sidebar() {
  const { user, signOut } = useAuth()
  const { pathname, search } = useLocation()
  const openProject = useOpenProject()
  const project = pathname.match(/^\/homes\/(\d+)/)?.[1]
  const architect = pathname.endsWith('/studio') && (search === '' || search === '?tool=architect')

  useEffect(() => {
    try { if (project) localStorage.setItem('lastProject', project) } catch { /* браузер запретил память */ }
  }, [project])

  return (
    <aside className="side">
      <NavLink to="/" className="logo">⌂ MyHome</NavLink>
      <nav>
        <NavLink to="/" end><Icon name="home" />Главная</NavLink>
        <NavLink to="/projects"><Icon name="folder" />Мои проекты</NavLink>
        <button className={architect ? 'side-link active' : 'side-link'} onClick={() => openProject('/studio?tool=architect')}><Icon name="ai" />AI Архитектор</button>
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
