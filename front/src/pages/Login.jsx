import { useState } from 'react'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { Field, useToast } from '../ui.jsx'
import './Login.css'
import { lang, switchLang } from '../i18n/index.js'

export default function Login() {
  const { signIn } = useAuth()
  const toast = useToast()
  const [isNew, setIsNew] = useState(false)
  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    try {
      const result = isNew ? await api.register(form) : await api.login({ email: form.email, password: form.password })
      signIn(result)
    } catch (error) {
      toast(error.message, true)
    }
  }

  return (
    <div className="login-page">
      <div className="login-logo">⌂ MyHome</div>
      <button type="button" className="login-lang" onClick={switchLang}>🌐 {lang === 'ru' ? 'Русский' : 'Тоҷикӣ'}</button>

      {/* светящийся контур дома */}
      <svg className="login-house" viewBox="100 290 610 470" aria-hidden="true">
        <path d="M160 470L260 325L550 422L636 470M160 470L444 586L636 470M160 470V605L444 731L636 605V470M444 586V731M160 470L346 374L260 325M346 374L539 438L550 422M539 438L636 470M539 438L444 586" />
        <path d="M212 528L260 549V607L212 586ZM309 572L357 593V699L309 678ZM502 586L550 555V612L502 644Z" />
        <ellipse cx="405" cy="692" rx="290" ry="58" />
      </svg>

      <div className="login-card">
        <h1>Спроектируйте свой дом</h1>
        <p>План, мебель, 3D-вид и примерная цена</p>
        <div className="login-tabs">
          <button type="button" className={isNew ? '' : 'on'} onClick={() => setIsNew(false)}>Войти</button>
          <button type="button" className={isNew ? 'on' : ''} onClick={() => setIsNew(true)}>Регистрация</button>
        </div>
        <form onSubmit={submit}>
          {isNew && <Field label="Имя и фамилия"><input required minLength={2} value={form.fullName} onChange={set('fullName')} /></Field>}
          <Field label="Эл. почта"><input type="email" required placeholder="name@mail.tj" value={form.email} onChange={set('email')} /></Field>
          <Field label="Пароль"><input type="password" required minLength={6} placeholder="••••••••" value={form.password} onChange={set('password')} /></Field>
          <button className="login-submit">{isNew ? 'Зарегистрироваться' : 'Войти'}</button>
        </form>
      </div>
    </div>
  )
}
