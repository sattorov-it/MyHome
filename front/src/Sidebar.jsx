import { useEffect } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import Icon from './Icon.jsx'
import VoiceChat, { clearHistory } from './voice/VoiceChat.jsx'
import { useAuth } from './auth.jsx'

export default function Sidebar() {
  const { user, signOut } = useAuth()
  const { pathname } = useLocation()
  const project = pathname.match(/^\/homes\/(\d+)/)?.[1]

  useEffect(() => {
    try { if (project) localStorage.setItem('lastProject', project) } catch { /* браузер запретил память */ }
  }, [project])

  return (
    <aside className="side">
      <NavLink to="/" className="logo">⌂ MyHome</NavLink>
      <nav>
        <NavLink to="/" end><Icon name="home" />Главная</NavLink>
        <NavLink to="/projects"><Icon name="folder" />Мои проекты</NavLink>
        <NavLink to="/architect"><Icon name="ai" />AI Архитектор</NavLink>
        <NavLink to="/catalog"><Icon name="catalog" />Каталог</NavLink>
        {user.role === 'Admin' && <NavLink to="/users"><Icon name="users" />Пользователи</NavLink>}
        <VoiceChat homeId={project} />
      </nav>
      <div className="side-user">
        <NavLink to="/profile"><Icon name="user" />{user.fullName}</NavLink>
        <button className="side-link" onClick={() => { clearHistory(); signOut() }}><Icon name="exit" />Выйти</button>
      </div>
    </aside>
  )
}
