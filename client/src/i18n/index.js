import { patterns, words } from './tg.js'

// выбранный язык: 'ru' или 'tg'
function saved() {
  try { return localStorage.getItem('lang') === 'tg' ? 'tg' : 'ru' } catch { return 'ru' }
}
export const lang = saved()

export function switchLang() {
  try { localStorage.setItem('lang', lang === 'ru' ? 'tg' : 'ru') } catch { return }
  window.location.reload()
}

// Переводит один текст. Если перевода нет, оставляет как есть
export function tr(text) {
  if (lang === 'ru' || typeof text !== 'string') return text
  const [, before, core, after] = text.match(/^(\s*)([\s\S]*?)(\s*)$/)
  if (!core) return text
  if (core.includes('\n')) return before + core.split('\n').map(tr).join('\n') + after
  if (words[core]) return before + words[core] + after
  for (const [pattern, build] of patterns) {
    const found = core.match(pattern)
    if (found) return before + build(tr, ...found.slice(1)) + after
  }
  return text
}

// свойства, в которых лежит видимый пользователю текст
const props = ['placeholder', 'title', 'label', 'aria-label', 'alt', 'text', 'empty']
const one = (child) => (Array.isArray(child) ? child.map(one) : tr(child))

export function translateProps(input) {
  if (lang === 'ru' || !input) return input
  const output = { ...input }
  if ('children' in output) output.children = one(output.children)
  for (const name of props) if (typeof output[name] === 'string') output[name] = tr(output[name])
  return output
}
