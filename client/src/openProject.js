import { useNavigate } from 'react-router-dom'
import { api } from './api.js'
import { useToast } from './ui.jsx'

// Открывает инструмент в последнем проекте. Если проектов нет — предлагает создать
export function useOpenProject() {
  const navigate = useNavigate()
  const toast = useToast()

  return async (path) => {
    try {
      const { data } = await api.homes({ page: 1, pageSize: 100 })
      let last = null
      try { last = localStorage.getItem('lastProject') } catch { /* браузер запретил память */ }
      const home = data.find((h) => String(h.id) === last) || data[0]
      if (home) return navigate(`/homes/${home.id}${path}`)
      toast('Сначала создайте проект')
      navigate('/homes/new')
    } catch (e) {
      toast(e.message, true)
    }
  }
}
