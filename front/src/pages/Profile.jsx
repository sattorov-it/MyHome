import { useState } from 'react'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { Card, Field, useToast } from '../ui.jsx'
import { roles } from '../labels.js'

export default function Profile() {
  const { user, signIn } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState({ oldPassword: '', newPassword: '' })

  async function submit(e) {
    e.preventDefault()
    try {
      signIn(await api.changePassword(form))
      setForm({ oldPassword: '', newPassword: '' })
      toast('Пароль изменён')
    } catch (error) {
      toast(error.message, true)
    }
  }

  return (
    <div className="two">
      <Card title="Мой профиль">
        <table><tbody>
          <tr><th>Имя</th><td>{user.fullName}</td></tr>
          <tr><th>Эл. почта</th><td>{user.email}</td></tr>
          <tr><th>Роль</th><td><span className="badge">{roles[user.role]}</span></td></tr>
        </tbody></table>
      </Card>
      <Card title="Смена пароля">
        <form onSubmit={submit}>
          <Field label="Старый пароль"><input type="password" required value={form.oldPassword} onChange={(e) => setForm({ ...form, oldPassword: e.target.value })} /></Field>
          <Field label="Новый пароль"><input type="password" required minLength={6} value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} /></Field>
          <button>Сменить</button>
        </form>
      </Card>
    </div>
  )
}
