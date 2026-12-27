import { useState } from 'react'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { Card, Field, useToast } from '../ui.jsx'

export default function Profile() {
  const { user } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState({ oldPassword: '', newPassword: '' })

  async function submit(e) {
    e.preventDefault()
    try {
      await api.changePassword(form)
      setForm({ oldPassword: '', newPassword: '' })
      toast('Парол иваз шуд')
    } catch (error) {
      toast(error.message, true)
    }
  }

  return (
    <div className="two">
      <Card title="Профили ман">
        <table><tbody>
          <tr><th>Ном</th><td>{user.fullName}</td></tr>
          <tr><th>Email</th><td>{user.email}</td></tr>
          <tr><th>Нақш</th><td><span className="badge">{user.role}</span></td></tr>
        </tbody></table>
      </Card>
      <Card title="Иваз кардани парол">
        <form onSubmit={submit}>
          <Field label="Пароли кӯҳна"><input type="password" required value={form.oldPassword} onChange={(e) => setForm({ ...form, oldPassword: e.target.value })} /></Field>
          <Field label="Пароли нав"><input type="password" required minLength={6} value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} /></Field>
          <button>Иваз кардан</button>
        </form>
      </Card>
    </div>
  )
}
