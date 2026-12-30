import { useRef, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import Icon from '../Icon.jsx'
import { lang } from '../i18n/index.js'
import { runVoice } from './commands.js'
import './voice.css'

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
const errors = {
  'not-allowed': 'Разрешите браузеру использовать микрофон.',
  'no-speech': 'Не расслышал. Повторите, пожалуйста.',
  network: 'Для распознавания речи нужен интернет.'
}

// переписка общая для окошка и страницы «Голосовой чат»
const history = []
export const clearHistory = () => { history.length = 0 }
const examples = ['Участок 25 на 30, 3 спальни, гараж', 'Поставь диван в зал', 'Сделай кухню 16 квадратов', 'Сколько стоит?']

// Голосовой чат: слушает и делает то, что сказали.
// На странице проекта это окошко поверх плана, отдельно — целая страница (page)
export default function VoiceChat({ homeId, page }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [listening, setListening] = useState(false)
  const [busy, setBusy] = useState(false)
  const [, setCount] = useState(0)
  const [text, setText] = useState('')
  const recognition = useRef(null)
  const speech = useRef(lang === 'tg' ? 'tg-TJ' : 'ru-RU')

  const add = (message, mine) => {
    history.push({ message, mine })
    setCount(history.length)
  }

  function say(message) {
    add(message)
    // вслух читаем только по-русски: таджикского голоса в браузерах обычно нет
    if (lang === 'ru' && window.speechSynthesis) {
      const voice = new SpeechSynthesisUtterance(message)
      voice.lang = 'ru-RU'
      window.speechSynthesis.speak(voice)
    }
  }

  async function send(value) {
    if (!value.trim() || busy) return
    add(value, true)
    setText('')
    setBusy(true)
    try {
      const created = await runVoice(value, homeId, say)
      if (created) navigate(`/homes/${created}`)
      window.dispatchEvent(new Event('myhome:changed'))
    } catch (e) {
      say(e.message)
    }
    setBusy(false)
  }

  function listen() {
    if (!Recognition) return say('Этот браузер не умеет слушать. Откройте программу в Google Chrome или напишите текстом.')
    if (listening) return recognition.current.stop()
    window.speechSynthesis?.cancel()
    const r = new Recognition()
    r.lang = speech.current
    r.interimResults = true
    r.continuous = true // не выключаться на первой паузе
    let pause // таймер тишины
    let heard = ''
    let failed = false
    r.onresult = (e) => {
      heard = Array.from(e.results).map((x) => x[0].transcript).join(' ')
      setText(heard)
      // 3 секунды тишины: значит, человек договорил
      clearTimeout(pause)
      pause = setTimeout(() => r.stop(), 3000)
    }
    r.onerror = (e) => {
      if (e.error === 'no-speech' && heard) return
      failed = true
      if (e.error === 'language-not-supported' && speech.current === 'tg-TJ') {
        speech.current = 'ru-RU'
        say('Браузер не распознаёт таджикскую речь. Говорите по-русски или пишите по-таджикски.')
      } else if (errors[e.error]) say(errors[e.error])
    }
    r.onend = () => {
      clearTimeout(pause)
      setListening(false)
      if (!failed && heard) send(heard)
    }
    recognition.current = r
    setListening(true)
    r.start()
  }

  const messages = history.map((m, i) => <div key={i} className={m.mine ? 'mine' : ''}>{m.message}</div>)
  const micText = busy ? 'Делаю…' : listening ? '■ Стоп' : '🎤 Говорить'
  const form = (
    <form onSubmit={(e) => { e.preventDefault(); send(text) }}>
      <input value={text} placeholder="Или напишите здесь…" maxLength={500} onChange={(e) => setText(e.target.value)} />
      <button disabled={busy || !text.trim()}>➤</button>
    </form>
  )

  if (page) return (
    <div className="voice-page stack">
      <section className="card voice-hero">
        <div className={listening ? 'wave on' : 'wave'}>
          {Array.from({ length: 9 }, (_, i) => <i key={i} />)}
        </div>
        <button className={listening ? 'voice-mic on' : 'voice-mic'} disabled={busy} onClick={listen}>{micText}</button>
        <p className="muted">{listening ? 'Слушаю…' : 'Скажите или напишите, что сделать.'}</p>
        <div className="row chips">
          {examples.map((x) => <button key={x} className="chip ghost" onClick={() => setText(x)}>{x}</button>)}
        </div>
      </section>
      <section className="card">
        {history.length > 0 && <div className="voice-messages">{messages}</div>}
        {form}
      </section>
    </div>
  )

  // без открытого проекта кнопка ведёт на страницу чата
  if (!homeId) return <NavLink to="/voice" className="voice-open"><Icon name="mic" />Голосовой чат</NavLink>

  return <>
    <button className={open ? 'side-link voice-open active' : 'side-link voice-open'} onClick={() => setOpen(!open)}><Icon name="mic" />Голосовой чат</button>
    {open && <div className="voice-panel">
      <div className="voice-head"><b>Голосовой чат</b><button className="ghost small" onClick={() => setOpen(false)}>✕</button></div>
      <div className="voice-messages">
        {history.length === 0 && <p>Скажите, например: «участок 25 на 40, 3 спальни, гараж, поставь диван в зал»</p>}
        {messages}
      </div>
      <button className={listening ? 'voice-mic on' : 'voice-mic'} disabled={busy} onClick={listen}>{micText}</button>
      {listening && <p className="voice-state">Слушаю…</p>}
      {form}
    </div>}
  </>
}
