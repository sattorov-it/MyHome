import { createContext, useCallback, useContext, useState } from 'react'

const ToastContext = createContext(null)
export const useToast = () => useContext(ToastContext)

// Короткое сообщение внизу экрана
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)
  const show = useCallback((text, isError = false) => {
    const id = Date.now()
    setToast({ id, text, isError })
    setTimeout(() => setToast((t) => (t?.id === id ? null : t)), 4000)
  }, [])

  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast && <div role="status" className={toast.isError ? 'toast error' : 'toast'}>{toast.text}</div>}
    </ToastContext.Provider>
  )
}

export function Head({ over, title, children }) {
  return (
    <header className="head">
      <div><span className="over">{over}</span><h1>{title}</h1></div>
      <div className="row">{children}</div>
    </header>
  )
}

export function Box({ title, extra, children }) {
  return (
    <section className="box">
      {title && <div className="box-head"><h3>{title}</h3>{extra}</div>}
      {children}
    </section>
  )
}

export const Field = ({ label, children }) => <label className="field"><span>{label}</span>{children}</label>

export function Select({ value, onChange, options, empty, label }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      {empty && <option value="">{empty}</option>}
      {Object.entries(options).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
    </select>
  )
}

export function Segments({ value, onChange, options }) {
  return (
    <div className="segments">
      {Object.entries(options).map(([key, text]) => (
        <button type="button" key={key} className={value === key ? 'on' : ''} onClick={() => onChange(key)}>{text}</button>
      ))}
    </div>
  )
}

export function Pager({ result, onChange }) {
  if (!result || result.totalPages <= 1) return null
  return (
    <div className="row pager">
      <button className="soft" disabled={result.page <= 1} onClick={() => onChange(result.page - 1)}>← Назад</button>
      <span>{result.page} из {result.totalPages}</span>
      <button className="soft" disabled={result.page >= result.totalPages} onClick={() => onChange(result.page + 1)}>Дальше →</button>
    </div>
  )
}
