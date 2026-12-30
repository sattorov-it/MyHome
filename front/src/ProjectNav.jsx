import { useLocation, useNavigate } from 'react-router-dom'

// Разделы одного проекта. 2D, 3D, мебель и участок находятся в разделе «План дома»
export default function ProjectNav({ id }) {
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const current = pathname.endsWith('/studio') ? search : ''
  const sections = [
    ['', 'План дома', `/homes/${id}`],
    ['?tool=walk', 'Прогулка', `/homes/${id}/studio?tool=walk`],
    ['?tool=pdf', 'PDF Экспорт', `/homes/${id}/studio?tool=pdf`]
  ]

  return (
    <div className="tabs project-nav">
      {sections.map(([key, label, path]) => (
        <button key={label} className={current === key ? 'on' : ''} onClick={() => navigate(path)}>{label}</button>
      ))}
    </div>
  )
}
