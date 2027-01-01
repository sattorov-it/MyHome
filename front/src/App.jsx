import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { useAuth } from './auth.jsx'
import { ToastProvider } from './ui.jsx'
import { lang, switchLang } from './i18n/index.js'
import Sidebar from './Sidebar.jsx'
import Home from './pages/Home.jsx'
import Architect from './pages/Architect.jsx'
import Voice from './pages/Voice.jsx'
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
  const [light, setLight] = useState(() => { try { return localStorage.getItem('theme') === 'light' } catch { return false } })
  // тема действует только после входа, страница входа не меняется
  useEffect(() => {
    document.documentElement.dataset.theme = user && light ? 'light' : 'dark'
    try { localStorage.setItem('theme', light ? 'light' : 'dark') } catch { /* браузер запретил память */ }
  }, [user, light])
  // Страница только для вошедшего человека
  const secure = (page) => (user ? page : <Navigate to="/login" replace />)
  const language = <button className="ghost light" onClick={switchLang}>🌐 {lang === 'ru' ? 'Русский' : 'Тоҷикӣ'}</button>

  return (
    <ToastProvider>
      <div className={user ? 'app-shell' : undefined}>
        {user && <Sidebar />}
        <div className="app-main">
          <nav className="topbar">
            {user ? <><Search /><span className="spacer" /></> : <><span className="logo">⌂ MyHome</span><span className="spacer" /></>}
            {user ? <>
              <div className="switch">
                <button className={light ? 'on' : ''} aria-label="Светлая" title="Светлая" onClick={() => setLight(true)}>☀️</button>
                <button className={light ? '' : 'on'} aria-label="Тёмная" title="Тёмная" onClick={() => setLight(false)}>🌙</button>
              </div>
              <div className="switch">
                <button className={lang === 'ru' ? 'on' : ''} title="Русский" onClick={() => lang !== 'ru' && switchLang()}>RU</button>
                <button className={lang === 'tg' ? 'on' : ''} title="Тоҷикӣ" onClick={() => lang !== 'tg' && switchLang()}>TJ</button>
              </div>
            </> : language}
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
              <Route path="/architect" element={secure(<Architect />)} />
              <Route path="/voice" element={secure(<Voice />)} />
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
