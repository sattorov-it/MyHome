import { createContext, useCallback, useContext, useState } from 'react'

// Паёмҳои кӯтоҳ дар поёни экран
const ToastContext = createContext(null)
export const useToast = () => useContext(ToastContext)

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)

  const show = useCallback((text, isError = false) => {
    const id = Date.now()
    setToast({ id, text, isError })
    setTimeout(() => setToast((current) => (current?.id === id ? null : current)), 4000)
  }, [])

  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast && <div role="status" className={toast.isError ? 'toast error' : 'toast'}>{toast.text}</div>}
    </ToastContext.Provider>
  )
}

export function Card({ title, extra, children, className = '' }) {
  return (
    <section className={'card ' + className}>
      {title && <header className="card-head"><h3>{title}</h3>{extra}</header>}
      {children}
    </section>
  )
}

export function Field({ label, children }) {
  return <label className="field"><span>{label}</span>{children}</label>
}

export function Select({ value, onChange, options, empty }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      {empty && <option value="">{empty}</option>}
      {Object.entries(options).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select>
  )
}

export function Pager({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null
  return (
    <div className="pager">
      <button className="ghost" disabled={page <= 1} onClick={() => onChange(page - 1)}>‹ Қаблӣ</button>
      <span>{page} / {totalPages}</span>
      <button className="ghost" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>Баъдӣ ›</button>
    </div>
  )
}
