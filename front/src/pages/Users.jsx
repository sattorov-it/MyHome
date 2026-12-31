import { tr } from '../i18n/index.js'
import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { Card, Field, Pager, Select, useToast } from '../ui.jsx'
import { roles } from '../labels.js'
import Profile from './Profile.jsx'

export default function Users() {
  const me = useAuth().user
  const toast = useToast()
  const [page, setPage] = useState(1)
  const [result, setResult] = useState(null)

  const [search, setSearch] = useState('')
  const [stats, setStats] = useState(null)
  const [passwordFor, setPasswordFor] = useState(null)
  const [password, setPassword] = useState('')
  const fail = (e) => toast(e.message, true)

  const load = () => {
    api.users({ search, page, pageSize: 20 }).then(setResult).catch(fail)
    api.stats().then(setStats).catch(fail)
  }
  useEffect(() => { load() }, [page, search])

  async function run(action, message) {
    try {
      await action()
      toast(message)
      load()
    } catch (e) {
      fail(e)
    }
  }

  const setRole = (user, role) => run(() => api.setRole(user.id, role), 'Роль изменена')

  function remove(user) {
    if (!window.confirm(tr(`Удалить пользователя «${user.fullName}» и все его проекты?`))) return
    run(() => api.deleteUser(user.id), 'Пользователь удалён')
  }

  function block(user) {
    const blocked = !user.isBlocked
    if (blocked && !window.confirm(tr(`Заблокировать пользователя «${user.fullName}»?`))) return
    run(() => api.blockUser(user.id, blocked), blocked ? 'Пользователь заблокирован' : 'Пользователь разблокирован')
  }

  function savePassword(e) {
    e.preventDefault()
    run(async () => {
      await api.setUserPassword(passwordFor.id, password)
      setPasswordFor(null)
    }, 'Пароль изменён')
  }

  return (
    <>
      <div className="page-head"><h1>Пользователи</h1></div>
      <div className="stack">
      {stats && (
        <div className="stats">
          <Card><p className="muted">Пользователей</p><h2>{stats.users}</h2></Card>
          <Card><p className="muted">Проектов</p><h2>{stats.homes}</h2></Card>
          <Card><p className="muted">Заблокировано</p><h2>{stats.blocked}</h2></Card>
        </div>
      )}
      <Card>
        <input type="search" placeholder="Поиск по имени или почте…" aria-label="Поиск пользователя" value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
        <div className="table-wrap"><table>
          <thead><tr><th>Имя</th><th>Эл. почта</th><th>Роль</th><th /></tr></thead>
          <tbody>{result?.data.map((u) => (
            <tr key={u.id}>
              <td>{u.fullName} {u.isBlocked && <span className="badge red">Заблокирован</span>}</td><td>{u.email}</td>
              <td>{u.id === me.id ? <span className="badge">{roles[u.role]}</span> : <Select value={u.role} options={roles} onChange={(role) => setRole(u, role)} />}</td>
              <td className="num">{u.id !== me.id && <>
                <button className="link" onClick={() => { setPasswordFor(u); setPassword('') }}>Новый пароль</button>{' / '}
                <button className="link" onClick={() => block(u)}>{u.isBlocked ? 'Разблокировать' : 'Заблокировать'}</button>{' / '}
                <button className="link red" onClick={() => remove(u)}>Удалить</button>
              </>}</td>
            </tr>
          ))}</tbody>
        </table></div>
        {result && <Pager page={result.page} totalPages={result.totalPages} onChange={setPage} />}
      </Card>
      {passwordFor && (
        <Card title="Новый пароль пользователю">
          <form onSubmit={savePassword}>
            <p className="muted">{passwordFor.email}</p>
            <Field label="Новый пароль"><input type="text" required minLength={6} maxLength={100} autoFocus value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
            <div className="row">
              <button>Сохранить</button>
              <button type="button" className="ghost" onClick={() => setPasswordFor(null)}>Отмена</button>
            </div>
          </form>
        </Card>
      )}
      <Profile />
      </div>
    </>
  )
}
