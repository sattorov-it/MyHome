import { useEffect, useRef, useState } from 'react'
import { api } from '../api.js'
import { useToast } from '../ui.jsx'

const examples = ['сделай диван синим', 'национальный стиль', 'сколько стоит?', 'отмени']

export default function Assistant({ homeId, number, onChanged }) {
  const toast = useToast()
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const list = useRef(null)

  const load = () => api.history(homeId).then(setMessages).catch((e) => toast(e.message, true))
  useEffect(() => { load() }, [homeId])
  useEffect(() => { list.current?.scrollTo(0, list.current.scrollHeight) }, [messages])

  async function send(value) {
    if (!value.trim() || busy) return
    setBusy(true)
    try {
      const reply = await api.ask(homeId, value)
      setText('')
      await load()
      if (reply.changed) await onChanged()
    } catch (e) {
      toast(e.message, true)
    }
    setBusy(false)
  }

  return (
    <div>
      <p className="muted">Помощник меняет вариант {number}</p>
      <div className="messages" ref={list}>{messages.map((m) => <div key={m.id} className={m.role === 'User' ? 'message mine' : 'message'}>{m.text}</div>)}</div>
      <div className="row">{examples.map((x) => <button key={x} className="soft small" disabled={busy} onClick={() => send(x)}>{x}</button>)}</div>
      <form className="row" onSubmit={(e) => { e.preventDefault(); send(text) }}>
        <input className="grow" aria-label="Сообщение" maxLength={500} placeholder="Напишите команду…" value={text} onChange={(e) => setText(e.target.value)} />
        <button disabled={busy || !text.trim()}>➤</button>
      </form>
    </div>
  )
}
