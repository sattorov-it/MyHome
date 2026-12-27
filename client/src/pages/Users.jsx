import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { Card, Pager, Select, useToast } from '../ui.jsx'

export default function Users() {
  const me = useAuth().user
  const toast = useToast()
  const [page, setPage] = useState(1)
  const [result, setResult] = useState(null)

  const load = () => api.users({ page, pageSize: 20 }).then(setResult).catch((e) => toast(e.message, true))
  useEffect(() => { load() }, [page])

  async function setRole(user, role) {
    try {
      await api.setRole(user.id, role)
      toast('Нақш иваз шуд')
      load()
    } catch (e) {
      toast(e.message, true)
    }
  }

  return (
    <>
      <div className="page-head"><h1>Корбарон</h1></div>
      <Card>
        <div className="table-wrap"><table>
          <thead><tr><th>Ном</th><th>Email</th><th>Нақш</th></tr></thead>
          <tbody>{result?.data.map((u) => (
            <tr key={u.id}>
              <td>{u.fullName}</td><td>{u.email}</td>
              <td>{u.id === me.id ? <span className="badge">{u.role}</span> : <Select value={u.role} options={{ User: 'User', Admin: 'Admin' }} onChange={(role) => setRole(u, role)} />}</td>
            </tr>
          ))}</tbody>
        </table></div>
        {result && <Pager page={result.page} totalPages={result.totalPages} onChange={setPage} />}
      </Card>
    </>
  )
}
