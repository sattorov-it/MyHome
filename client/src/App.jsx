import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from './auth.jsx'
import { ToastProvider } from './ui.jsx'
import { lang, switchLang } from './i18n/index.js'
import VoiceChat from './voice/VoiceChat.jsx'
import Sidebar from './Sidebar.jsx'
import Home from './pages/Home.jsx'
import Login from './pages/Login.jsx'
import Homes from './pages/Homes.jsx'
import HomeForm from './pages/HomeForm.jsx'
import PlanPage from './pages/PlanPage.jsx'
import Catalog from './pages/Catalog.jsx'
import Profile from './pages/Profile.jsx'
import Users from './pages/Users.jsx'
import AdvancedStudio from './pages/AdvancedStudio.jsx'

// Поиск проектов в верхней строке
function Search() {
  const navigate = useNavigate()
  const [text, setText] = useState('')
  return (
    <form className="search" onSubmit={(e) => { e.preventDefault(); navigate('/projects?search=' + encodeURIComponent(text)) }}>
      <input aria-label="Поиск" placeholder="Поиск проектов…" value={text} onChange={(e) => setText(e.target.value)} />
    </form>
  )
}

export default function App() {
  const { user } = useAuth()
  const location = useLocation()
  // номер открытого проекта, если мы внутри проекта
  const project = location.pathname.match(/^\/homes\/(\d+)/)?.[1]

  // Страница только для вошедшего человека
  const secure = (page) => (user ? page : <Navigate to="/login" replace />)
  const language = <button className="ghost light" onClick={switchLang}>{lang === 'ru' ? 'Тоҷикӣ' : 'Русский'}</button>

  return (
    <ToastProvider>
      <div className={user ? 'app-shell' : undefined}>
        {user && <Sidebar />}
        <div className="app-main">
          <nav className="topbar">
            {user ? <><Search /><span className="spacer" /><VoiceChat homeId={project} /></> : <><span className="logo">⌂ MyHome</span><span className="spacer" /></>}
            {language}
          </nav>
          <main>
            <Routes>
              <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
              <Route path="/" element={secure(<Home />)} />
              <Route path="/projects" element={secure(<Homes key={location.search} />)} />
              <Route path="/homes/new" element={secure(<HomeForm />)} />
              <Route path="/homes/:id/edit" element={secure(<HomeForm />)} />
              <Route path="/homes/:id" element={secure(<PlanPage key={location.key} />)} />
              <Route path="/homes/:id/studio" element={secure(<AdvancedStudio />)} />
              <Route path="/catalog" element={secure(<Catalog />)} />
              <Route path="/profile" element={secure(<Profile />)} />
              <Route path="/users" element={secure(user?.role === 'Admin' ? <Users /> : <Navigate to="/" replace />)} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </div>
    </ToastProvider>
  )
}
