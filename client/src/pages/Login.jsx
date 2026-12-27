import { useState } from 'react'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { Card, Field, useToast } from '../ui.jsx'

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
    <div className="login stack">
      <div><h1>Хонаи худро тарҳрезӣ кунед</h1><p className="muted">План, мебел, намуди 3D ва нархи тахминӣ</p></div>
      <Card>
        <div className="tabs" style={{ marginBottom: 16 }}>
          <button type="button" className={isNew ? '' : 'on'} onClick={() => setIsNew(false)}>Даромадан</button>
          <button type="button" className={isNew ? 'on' : ''} onClick={() => setIsNew(true)}>Қайдгирӣ</button>
        </div>
        <form onSubmit={submit}>
          {isNew && <Field label="Ном ва насаб"><input required minLength={2} value={form.fullName} onChange={set('fullName')} /></Field>}
          <Field label="Email"><input type="email" required value={form.email} onChange={set('email')} /></Field>
          <Field label="Парол"><input type="password" required minLength={6} value={form.password} onChange={set('password')} /></Field>
          <button className="wide">{isNew ? 'Қайд шудан' : 'Даромадан'}</button>
        </form>
      </Card>
    </div>
  )
}
