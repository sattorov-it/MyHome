import { useState } from 'react'
import { api } from '../api.js'
import { Field, Segments, useToast } from '../ui.jsx'

export default function Auth({ onDone }) {
  const toast = useToast()
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    try {
      const { fullName, email, password } = form
      onDone(mode === 'login' ? await api.login({ email, password }) : await api.register({ fullName, email, password }))
    } catch (error) {
      toast(error.message, true)
    }
  }

  return (
    <div className="auth">
      <section className="auth-art">
        <span className="over">MyHome</span>
        <h1>Ваш дом —<br />от идеи до плана</h1>
        <p>Опишите участок и семью. Получите до трёх планировок, посмотрите их в 3D и пройдитесь по комнатам.</p>
        <ul><li>2D-чертёж и 3D-модель</li><li>Прогулка по дому</li><li>Мебель, стили и смета</li></ul>
      </section>
      <form className="auth-form" onSubmit={submit}>
        <Segments value={mode} onChange={setMode} options={{ login: 'Вход', register: 'Регистрация' }} />
        {mode === 'register' && <Field label="Имя и фамилия"><input required minLength={2} value={form.fullName} onChange={set('fullName')} /></Field>}
        <Field label="Email"><input type="email" required value={form.email} onChange={set('email')} /></Field>
        <Field label="Пароль"><input type="password" required minLength={6} value={form.password} onChange={set('password')} /></Field>
        <button className="big">{mode === 'login' ? 'Войти' : 'Создать аккаунт'}</button>
      </form>
    </div>
  )
}
