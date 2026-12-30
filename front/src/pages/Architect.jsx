import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { runVoice } from '../voice/commands.js'
import { Card, useToast } from '../ui.jsx'

const examples = ['Участок 25 на 30, 3 спальни, гараж', 'Дом 6 соток, 2 этажа, бассейн', 'Квартира 80 м², 2 спальни']
const styles = { '': 'Без стиля', 'современный стиль': 'Современный', 'классический стиль': 'Классика', 'скандинавский стиль': 'Скандинавский', 'национальный стиль': 'Национальный' }

// AI Архитектор: по описанию сразу строит дом (так же, как голосовой чат)
export default function Architect() {
  const navigate = useNavigate()
  const toast = useToast()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [messages, setMessages] = useState([])
  const [style, setStyle] = useState('')
  // здесь проект открывать не нужно, поэтому эту подсказку меняем
  const say = (message) => setMessages((list) => [...list, message === 'Сначала откройте проект или скажите размер участка.'
    ? 'Скажите размер участка или площадь, например «6 соток» или «25 на 40».' : message])

  async function build(e) {
    e.preventDefault()
    setBusy(true)
    setMessages([])
    try {
      // homeId = null: всегда создаётся новый проект
      const created = await runVoice(style ? `${text}, ${style}` : text, null, say)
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
          <p className="chips-title">Примеры:</p>
          <div className="row chips">
            {examples.map((x) => <button type="button" key={x} className="chip ghost" onClick={() => setText(x)}>{x}</button>)}
          </div>
          <p className="chips-title">Стиль:</p>
          <div className="row chips">
            {Object.entries(styles).map(([value, label]) => <button type="button" key={value} className={style === value ? 'chip ghost on' : 'chip ghost'} onClick={() => setStyle(value)}>{label}</button>)}
          </div>
          <button disabled={!text.trim() || busy}>{busy ? 'Строю…' : '✦ Построить дом'}</button>
        </form>
        {messages.length > 0 && <div className="messages" style={{ marginTop: 14 }}>
          {messages.map((m, i) => <div key={i} className="message">{m}</div>)}
        </div>}
      </Card>
    </>
  )
}
