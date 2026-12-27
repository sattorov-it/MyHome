// Ҳамаи дархостҳо ба API аз ҳамин ҷо мегузаранд

export function getToken() {
  return localStorage.getItem('token')
}

export function setToken(token) {
  if (token) localStorage.setItem('token', token)
  else localStorage.removeItem('token')
}

// Ҷавоби пурраро медиҳад: { message, data } ё { data, page, totalPages }
async function request(method, url, body) {
  const headers = {}
  if (getToken()) headers.Authorization = 'Bearer ' + getToken()
  if (body) headers['Content-Type'] = 'application/json'

  let response
  try {
    response = await fetch('/api/v1' + url, { method, headers, body: body && JSON.stringify(body) })
  } catch {
    throw new Error('Сервер дастрас нест')
  }

  const json = await response.json().catch(() => null)
  if (!response.ok) {
    if (response.status === 401 && getToken()) {
      setToken(null)
      window.location.href = '/login'
    }
    throw new Error(json?.message || 'Сервер дастрас нест. Санҷед, ки backend кор мекунад')
  }
  return json
}

function query(params) {
  const filled = Object.entries(params).filter(([, value]) => value !== '' && value != null)
  return '?' + new URLSearchParams(filled)
}

const data = (promise) => promise.then((response) => response.data)

export const api = {
  register: (dto) => data(request('POST', '/auth/register', dto)),
  login: (dto) => data(request('POST', '/auth/login', dto)),
  me: () => data(request('GET', '/auth/me')),
  changePassword: (dto) => data(request('POST', '/auth/change-password', dto)),

  users: (filter) => request('GET', '/users' + query(filter)),
  setRole: (id, role) => data(request('PUT', `/users/${id}/role`, { role })),

  understand: (text) => data(request('POST', '/helpers/understand', { text })),
  familyAdvice: (dto) => data(request('POST', '/helpers/family-advice', dto)),

  homes: (filter) => request('GET', '/homes' + query(filter)),
  home: (id) => data(request('GET', `/homes/${id}`)),
  addHome: (dto) => data(request('POST', '/homes', dto)),
  updateHome: (id, dto) => data(request('PUT', `/homes/${id}`, dto)),
  deleteHome: (id) => data(request('DELETE', `/homes/${id}`)),

  generatePlans: (homeId) => data(request('POST', `/homes/${homeId}/plans`)),
  plans: (homeId) => data(request('GET', `/homes/${homeId}/plans`)),
  plan: (id) => data(request('GET', `/plans/${id}`)),
  choosePlan: (id) => data(request('POST', `/plans/${id}/choose`)),
  moveWall: (id, dto) => data(request('POST', `/plans/${id}/move-wall`, dto)),
  renameSpace: (id, spaceId, name) => data(request('PUT', `/plans/${id}/spaces/${spaceId}/name`, { name })),
  finishSpace: (id, spaceId, dto) => data(request('PUT', `/plans/${id}/spaces/${spaceId}/finish`, dto)),

  applyTheme: (id, code) => data(request('POST', `/plans/${id}/theme/${code}`)),
  furnish: (id) => data(request('POST', `/plans/${id}/furnish`)),
  addFurniture: (id, dto) => data(request('POST', `/plans/${id}/furniture`, dto)),
  moveFurniture: (id, placedId, dto) => data(request('PUT', `/plans/${id}/furniture/${placedId}`, dto)),
  removeFurniture: (id, placedId) => data(request('DELETE', `/plans/${id}/furniture/${placedId}`)),
  cost: (id) => data(request('GET', `/plans/${id}/cost`)),

  share: (homeId) => data(request('POST', `/homes/${homeId}/share`)),
  stopSharing: (homeId) => data(request('DELETE', `/homes/${homeId}/share`)),
  votes: (homeId) => data(request('GET', `/homes/${homeId}/votes`)),
  shared: (code) => data(request('GET', `/shared/${code}`)),
  vote: (code, dto) => data(request('POST', `/shared/${code}/votes`, dto)),

  chatHistory: (homeId) => data(request('GET', `/homes/${homeId}/chat`)),
  chatAsk: (homeId, text) => data(request('POST', `/homes/${homeId}/chat`, { text })),

  products: (filter) => request('GET', '/catalog/products' + query(filter)),
  addProduct: (dto) => data(request('POST', '/catalog/products', dto)),
  updateProduct: (id, dto) => data(request('PUT', `/catalog/products/${id}`, dto)),
  deleteProduct: (id) => data(request('DELETE', `/catalog/products/${id}`)),
  materials: () => data(request('GET', '/catalog/materials')),
  themes: () => data(request('GET', '/catalog/themes'))
}
