import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { useToast } from '../ui.jsx'

export default function Style({ plan, run }) {
  const toast = useToast()
  const [themes, setThemes] = useState([])
  useEffect(() => { api.themes().then(setThemes).catch((e) => toast(e.message, true)) }, [])

  return (
    <div className="themes">
      {themes.map((t) => (
        <button key={t.code} className={plan.theme === t.name ? 'theme on' : 'theme'} onClick={() => run(() => api.theme(plan.id, t.code))}>
          <span className="sample tri">{[t.wallColor, t.accentColor, t.woodColor].map((c) => <i key={c} style={{ background: c }} />)}</span>
          {t.name}
        </button>
      ))}
    </div>
  )
}
