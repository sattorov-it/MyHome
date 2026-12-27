import { useEffect, useState } from 'react'
import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { api, getToken, setToken } from './api.js'
import Auth from './pages/Auth.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Wizard from './pages/Wizard.jsx'
import Project from './pages/Project.jsx'
import Shared from './pages/Shared.jsx'
import Catalog from './pages/Catalog.jsx'
import Account from './pages/Account.jsx'
import Team from './pages/Team.jsx'

export default function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(Boolean(getToken()))

  useEffect(() => {
    if (getToken()) api.me().then(setUser).catch(() => setToken(null)).finally(() => setLoading(false))
  }, [])

  function signIn(result) {
    setToken(result.token)
    setUser(result.user)
  }

  function signOut() {
    setToken(null)
    setUser(null)
  }

  if (loading) return <div className="empty">Загрузка…</div>

  // Страница только для вошедшего человека, с боковым меню
  const inside = (page) => !user ? <Navigate to="/login" replace /> : (
    <div className="shell">
      <aside className="side">
        <NavLink to="/" className="brand"><i>⌂</i><span>MyHome</span></NavLink>
        <NavLink to="/" end><i>▦</i><span>Проекты</span></NavLink>
        <NavLink to="/new"><i>＋</i><span>Новый проект</span></NavLink>
        <NavLink to="/catalog"><i>▤</i><span>Каталог</span></NavLink>
        {user.role === 'Admin' && <NavLink to="/team"><i>◎</i><span>Пользователи</span></NavLink>}
        <div className="side-end">
          <NavLink to="/account"><i>{user.fullName[0]}</i><span>{user.fullName}</span></NavLink>
          <button className="link" onClick={signOut}><i>⎋</i><span>Выйти</span></button>
        </div>
      </aside>
      <main>{page}</main>
    </div>
  )

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Auth onDone={signIn} />} />
      <Route path="/shared/:code" element={<Shared />} />
      <Route path="/" element={inside(<Dashboard />)} />
      <Route path="/new" element={inside(<Wizard />)} />
      <Route path="/projects/:id/edit" element={inside(<Wizard />)} />
      <Route path="/projects/:id" element={inside(<Project />)} />
      <Route path="/catalog" element={inside(<Catalog isAdmin={user?.role === 'Admin'} />)} />
      <Route path="/account" element={inside(<Account user={user} />)} />
      <Route path="/team" element={inside(user?.role === 'Admin' ? <Team me={user} /> : <Navigate to="/" replace />)} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
