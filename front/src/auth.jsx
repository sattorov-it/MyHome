import { createContext, useContext, useEffect, useState } from 'react'
import { api, getToken, setToken } from './api.js'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(Boolean(getToken()))

  useEffect(() => {
    if (!getToken()) return
    // если вход недействителен, api.js сам уберёт его; из-за отключённого сервера не выходим
    api.me().then(setUser).catch(() => {}).finally(() => setLoading(false))
  }, [])

  function signIn(result) {
    setToken(result.token)
    setUser(result.user)
  }

  function signOut() {
    setToken(null)
    setUser(null)
  }

  if (loading) return <div className="center">Загрузка…</div>
  return <AuthContext.Provider value={{ user, signIn, signOut }}>{children}</AuthContext.Provider>
}
