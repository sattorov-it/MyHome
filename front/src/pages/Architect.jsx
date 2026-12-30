import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { runVoice } from '../voice/commands.js'
import { Card, useToast } from '../ui.jsx'

// AI Архитектор: по описанию сразу строит дом (так же, как голосовой чат)
export default function Architect() {
  const navigate = useNavigate()
  const toast = useToast()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [messages, setMessages] = useState([])
  // здесь проект открывать не нужно, поэтому эту подсказку меняем
  const say = (message) => setMessages((list) => [...list, message === 'Сначала откройте проект или скажите размер участка.'
    ? 'Скажите размер участка или площадь, например «6 соток» или «25 на 40».' : message])

  async function build(e) {
    e.preventDefault()
    setBusy(true)
    setMessages([])
    try {
      // homeId = null: всегда создаётся новый проект
      const created = await runVoice(text, null, say)
      if (created) {
        toast('Дом построен')
        navigate(`/homes/${created}`)
      }
    } catch (error) {
      say(error.message)
    }
    setBusy(false)
  }

  return (
    <>
      <div className="page-head">
        <div><h1>AI Архитектор</h1><p className="muted">Опишите дом обычными словами, и он будет построен.</p></div>
      </div>
      <Card>
        <form onSubmit={build}>
          <textarea rows="4" maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder="Например: участок 25 на 30, 3 спальни, 2 этажа, гараж" />
          <button style={{ marginTop: 12 }} disabled={!text.trim() || busy}>{busy ? 'Строю…' : '✦ Построить дом'}</button>
        </form>
        {messages.length > 0 && <div className="messages" style={{ marginTop: 14 }}>
          {messages.map((m, i) => <div key={i} className="message">{m}</div>)}
        </div>}
      </Card>
    </>
  )
}
