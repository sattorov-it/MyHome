import { useState } from 'react'
import { api } from '../api.js'
import { roles } from '../text.js'
import { Box, Field, Head, useToast } from '../ui.jsx'

export default function Account({ user }) {
  const toast = useToast()
  const [form, setForm] = useState({ oldPassword: '', newPassword: '' })
  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value })

  async function save(e) {
    e.preventDefault()
    try {
      await api.changePassword(form)
      setForm({ oldPassword: '', newPassword: '' })
      toast('Пароль изменён')
    } catch (error) {
      toast(error.message, true)
    }
  }

  return (
    <>
      <Head over="Аккаунт" title={user.fullName} />
      <div className="two">
        <Box title="Профиль"><dl><dt>Email</dt><dd>{user.email}</dd><dt>Роль</dt><dd>{roles[user.role]}</dd></dl></Box>
        <Box title="Сменить пароль">
          <form onSubmit={save}>
            <Field label="Старый пароль"><input type="password" required value={form.oldPassword} onChange={set('oldPassword')} /></Field>
            <Field label="Новый пароль"><input type="password" required minLength={6} value={form.newPassword} onChange={set('newPassword')} /></Field>
            <button>Сменить</button>
          </form>
        </Box>
      </div>
    </>
  )
}
