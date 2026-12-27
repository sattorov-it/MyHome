import { useEffect, useRef, useState } from 'react'
import { api } from '../api.js'
import { Card, useToast } from '../ui.jsx'

const examples = ['диванро кабуд кун', 'услуби миллӣ', 'чанд сомонӣ мешавад?', 'бекор кун']

export default function ChatPanel({ homeId, onChanged }) {
  const toast = useToast()
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const list = useRef(null)

  const load = () => api.chatHistory(homeId).then(setMessages).catch((e) => toast(e.message, true))
  useEffect(() => { load() }, [homeId])
  useEffect(() => { list.current?.scrollTo(0, list.current.scrollHeight) }, [messages])

  async function send(value) {
    if (!value.trim() || busy) return
    setBusy(true)
    try {
      const reply = await api.chatAsk(homeId, value)
      setText('')
      await load()
      if (reply.changed) await onChanged()
    } catch (e) {
      toast(e.message, true)
    }
    setBusy(false)
  }

  return (
    <Card title="Ёвари хона">
      <div className="messages" ref={list}>
        {messages.length === 0 && <p className="muted">Фармон нависед ё яке аз намунаҳоро пахш кунед</p>}
        {messages.map((m) => <div key={m.id} className={m.role === 'User' ? 'message mine' : 'message'}>{m.text}</div>)}
      </div>
      <div className="row" style={{ marginBottom: 8 }}>
        {examples.map((x) => <button key={x} className="ghost small" disabled={busy} onClick={() => send(x)}>{x}</button>)}
      </div>
      <form className="row" onSubmit={(e) => { e.preventDefault(); send(text) }}>
        <input className="grow" aria-label="Паём" maxLength={500} placeholder="Нависед…" value={text} onChange={(e) => setText(e.target.value)} />
        <button disabled={busy || !text.trim()}>➤</button>
      </form>
    </Card>
  )
}
