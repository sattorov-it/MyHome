import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { roles } from '../text.js'
import { Box, Head, Pager, Select, useToast } from '../ui.jsx'

export default function Team({ me }) {
  const toast = useToast()
  const [page, setPage] = useState(1)
  const [result, setResult] = useState(null)
  const fail = (e) => toast(e.message, true)
  const load = () => api.users({ page, pageSize: 20 }).then(setResult).catch(fail)
  useEffect(() => { load() }, [page])

  const change = (user, role) => api.setRole(user.id, role).then(() => { toast('Роль изменена'); load() }).catch(fail)

  return (
    <>
      <Head over="Администрирование" title="Пользователи" />
      <Box>
        <table>
          <thead><tr><th>Имя</th><th>Email</th><th>Роль</th></tr></thead>
          <tbody>{result?.data.map((u) => (
            <tr key={u.id}>
              <td>{u.fullName}</td><td>{u.email}</td>
              <td>{u.id === me.id ? roles[u.role] : <Select label="Роль" value={u.role} options={roles} onChange={(role) => change(u, role)} />}</td>
            </tr>
          ))}</tbody>
        </table>
        <Pager result={result} onChange={setPage} />
      </Box>
    </>
  )
}
