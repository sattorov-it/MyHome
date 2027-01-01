import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import VoiceChat from '../voice/VoiceChat.jsx'

// Страница голосового чата. Команды про дом выполняются в последнем открытом проекте
export default function Voice() {
  const [home, setHome] = useState(null)

  useEffect(() => {
    let id = null
    try { id = localStorage.getItem('lastProject') } catch { /* браузер запретил память */ }
    if (id) api.home(id).then(setHome).catch(() => {})
  }, [])

  return (
    <>
      <div className="page-head">
        <h1>Голосовой чат</h1>
        {home && <Link to={`/homes/${home.id}`} className="button ghost">{`Открыть проект: ${home.name}`}</Link>}
      </div>
      <VoiceChat page homeId={home?.id} />
    </>
  )
}
