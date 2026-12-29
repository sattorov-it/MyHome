import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './auth.jsx'
import { ToastProvider } from './ui.jsx'
import { lang, switchLang } from './i18n/index.js'
import VoiceChat from './voice/VoiceChat.jsx'
import Login from './pages/Login.jsx'
import Homes from './pages/Homes.jsx'
import HomeForm from './pages/HomeForm.jsx'
import PlanPage from './pages/PlanPage.jsx'
import Catalog from './pages/Catalog.jsx'
import Profile from './pages/Profile.jsx'
import Users from './pages/Users.jsx'
import Shared from './pages/Shared.jsx'
import AdvancedStudio from './pages/AdvancedStudio.jsx'

export default function App() {
  const { user, signOut } = useAuth()
  // номер открытого проекта, если мы внутри проекта
  const project = useLocation().pathname.match(/^\/homes\/(\d+)/)?.[1]

  // Страница только для вошедшего человека
  const secure = (page) => (user ? page : <Navigate to="/login" replace />)

  return (
    <ToastProvider>
      <nav className="topbar">
        <NavLink to="/" className="logo">⌂ MyHome</NavLink>
        {user && <>
          <NavLink to="/" end>Мои проекты</NavLink>
          <NavLink to="/catalog">Каталог</NavLink>
          {project && <NavLink to={`/homes/${project}/studio`} className="button small">✦ Расширенная студия</NavLink>}
          {user.role === 'Admin' && <NavLink to="/users">Пользователи</NavLink>}
          <span className="spacer" />
          <NavLink to="/profile">{user.fullName}</NavLink>
          <button className="ghost light" onClick={signOut}>Выйти</button>
        </>}
        {!user && <span className="spacer" />}
        <button className="ghost light" onClick={switchLang}>{lang === 'ru' ? 'Тоҷикӣ' : 'Русский'}</button>
      </nav>
      <main>
        <Routes>
          <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
          <Route path="/shared/:code" element={<Shared />} />
          <Route path="/" element={secure(<Homes />)} />
          <Route path="/homes/new" element={secure(<HomeForm />)} />
          <Route path="/homes/:id/edit" element={secure(<HomeForm />)} />
          <Route path="/homes/:id" element={secure(<PlanPage />)} />
          <Route path="/homes/:id/studio" element={secure(<AdvancedStudio />)} />
          <Route path="/catalog" element={secure(<Catalog />)} />
          <Route path="/profile" element={secure(<Profile />)} />
          <Route path="/users" element={secure(user?.role === 'Admin' ? <Users /> : <Navigate to="/" replace />)} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {user && <VoiceChat homeId={project} />}
    </ToastProvider>
  )
}
