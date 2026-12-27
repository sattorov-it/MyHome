// Все запросы к backend идут отсюда
export const getToken = () => localStorage.getItem('token')

export function setToken(token) {
  if (token) localStorage.setItem('token', token)
  else localStorage.removeItem('token')
}

async function request(method, url, body) {
  const headers = {}
  if (getToken()) headers.Authorization = 'Bearer ' + getToken()
  if (body) headers['Content-Type'] = 'application/json'

  const offline = 'Сервер недоступен. Проверьте, что backend запущен'
  let response
  try {
    response = await fetch('/api/v1' + url, { method, headers, body: body && JSON.stringify(body) })
  } catch {
    throw new Error(offline)
  }

  const json = await response.json().catch(() => null)
  if (!response.ok) {
    if (response.status === 401 && getToken()) {
      setToken(null)
      window.location.href = '/login'
    }
    throw new Error(json?.message || offline)
  }
  return json
}

// get, post... возвращают только data. page возвращает и номера страниц
const data = (method) => (url, body) => request(method, url, body).then((r) => r.data)
const get = data('GET')
const post = data('POST')
const put = data('PUT')
const del = data('DELETE')
const page = (url, filter) => {
  const filled = Object.entries(filter).filter(([, v]) => v !== '' && v != null)
  return request('GET', url + '?' + new URLSearchParams(filled))
}

export const api = {
  register: (dto) => post('/auth/register', dto),
  login: (dto) => post('/auth/login', dto),
  me: () => get('/auth/me'),
  changePassword: (dto) => post('/auth/change-password', dto),
  users: (filter) => page('/users', filter),
  setRole: (id, role) => put(`/users/${id}/role`, { role }),

  understand: (text) => post('/helpers/understand', { text }),
  advice: (family) => post('/helpers/family-advice', family),

  homes: (filter) => page('/homes', filter),
  home: (id) => get(`/homes/${id}`),
  addHome: (dto) => post('/homes', dto),
  updateHome: (id, dto) => put(`/homes/${id}`, dto),
  deleteHome: (id) => del(`/homes/${id}`),

  generate: (homeId) => post(`/homes/${homeId}/plans`),
  plans: (homeId) => get(`/homes/${homeId}/plans`),
  plan: (id) => get(`/plans/${id}`),
  choose: (id) => post(`/plans/${id}/choose`),
  moveWall: (id, dto) => post(`/plans/${id}/move-wall`, dto),
  rename: (id, spaceId, name) => put(`/plans/${id}/spaces/${spaceId}/name`, { name }),
  finish: (id, spaceId, dto) => put(`/plans/${id}/spaces/${spaceId}/finish`, dto),
  theme: (id, code) => post(`/plans/${id}/theme/${code}`),
  furnish: (id) => post(`/plans/${id}/furnish`),
  addItem: (id, dto) => post(`/plans/${id}/furniture`, dto),
  moveItem: (id, itemId, dto) => put(`/plans/${id}/furniture/${itemId}`, dto),
  removeItem: (id, itemId) => del(`/plans/${id}/furniture/${itemId}`),
  cost: (id) => get(`/plans/${id}/cost`),

  share: (homeId) => post(`/homes/${homeId}/share`),
  unshare: (homeId) => del(`/homes/${homeId}/share`),
  votes: (homeId) => get(`/homes/${homeId}/votes`),
  shared: (code) => get(`/shared/${code}`),
  vote: (code, dto) => post(`/shared/${code}/votes`, dto),
  history: (homeId) => get(`/homes/${homeId}/chat`),
  ask: (homeId, text) => post(`/homes/${homeId}/chat`, { text }),

  products: (filter) => page('/catalog/products', filter),
  addProduct: (dto) => post('/catalog/products', dto),
  updateProduct: (id, dto) => put(`/catalog/products/${id}`, dto),
  deleteProduct: (id) => del(`/catalog/products/${id}`),
  materials: () => get('/catalog/materials'),
  themes: () => get('/catalog/themes')
}
