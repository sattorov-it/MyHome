// Понимает, что человек сказал голосом, и делает это
import { api } from '../api.js'
import { saveFloors } from '../plan/floors.js'
import { tr } from '../i18n/index.js'

const has = (text, words) => new RegExp(`(^|[^а-яёӣӯҳқғҷ])(${words})`, 'i').test(text)
const ADD = 'добав|постав|илова|гузор'
const CHANGE = `${ADD}|убер|удал|сдела|покрас|перекрас|отмен|нест|тоза|бекор|ранг`
const THINGS = 'диван|телевизор|тв |шкаф|кроват|холодильник|плит|ковер|ковёр|ковр|тумбочк|стол|стиральн|дастарх|полк|стен|ҷевон|кат|қолин|яхдон|миз|девор'
// слова о самом доме: участок, площадь, комнаты
const HOUSE = 'дом|участ|замин|ҳавли|сот|квадрат|метр|гектар|квартир|гараж|бассейн|ҳавз|террас|айвон|спал|туалет|ванн|ҳаммом|гостев|меҳмон|детск|кабинет|кладов|прихож|кухн|ошхона|хона|зал'
const SECOND = '2 этаж|второй этаж|два этажа|2 этажа|двухэтаж|ошёнаи 2|дуошёна|ду ошёна'
const OTHER = 'стил|услуб|сколько|стоит|цен|солнц|площад|нарх|чанд'

// «диван и телевизор в зал» → отдельные фразы с глаголом в каждой
export function split(text) {
  let thing = ''
  const parts = text.split(/[,.;!?](?!\d)| и | а также | потом | затем | ва | баъд /i).map((s) => s.trim()).filter(Boolean).map((part) => {
    // «сделай его красным» — это про предмет из прошлой фразы
    const s = thing ? part.replace(/(^| )(его|её|ее|их|онро)(?= |$)/i, `$1${thing}`) : part
    thing = s.match(new RegExp(`(^| )((${THINGS.trim()})[а-яёӣӯҳқғҷ]*)`, 'i'))?.[2] || thing
    return s
  })
  // в русском глагол стоит в первой фразе, в таджикском — в последней
  const verbs = parts.map((s) => s.match(new RegExp(`(${CHANGE})\\S*`, 'i'))?.[0] || (/ кун$/i.test(s) ? 'кун' : ''))
  return parts.map((s, i) => {
    if (verbs[i] || !has(s, THINGS)) return s
    const verb = verbs.slice(0, i).reverse().find(Boolean) || verbs.slice(i).find(Boolean)
    return verb ? `${s} ${verb}` : s
  })
}

// фраза для помощника (мебель, цвет, стиль), а не для плана дома
const isCommand = (s) => has(s, THINGS) || (has(s, `${CHANGE}|${OTHER}`) && !has(s, HOUSE))

// «25 на 40» → отношение длинной стороны к короткой
function ratio(text) {
  const size = text.match(/(\d+(?:[.,]\d+)?)\s*(?:метр\S*\s*)?(?:на|ба|х|x|×|\*)\s*(\d+(?:[.,]\d+)?)/i)
  if (!size) return 1.5
  const [a, b] = [size[1], size[2]].map((n) => Number(n.replace(',', '.')))
  return Math.min(4, Math.max(0.5, Math.round(Math.max(a, b) / Math.min(a, b) * 10) / 10))
}

async function chat(homeId, commands, say) {
  for (const command of commands) say((await api.chatAsk(homeId, command)).text)
}

async function createProject(wish, text, commands, say) {
  if (!wish.areaM2) return say('Скажите размер участка или площадь, например «6 соток» или «25 на 40».')
  if (wish.areaM2 < 20 || wish.areaM2 > 10000) return say('Площадь должна быть от 20 м² до 1 гектара.')
  const kind = wish.kind || 'Land'
  const land = kind === 'Land'
  say('Создаю проект…')
  const home = await api.addHome({
    name: `${tr('Дом')} ${wish.areaM2} м²`, kind, areaM2: wish.areaM2, plotRatio: ratio(text), facade: 'South', budget: 'Standard',
    pool: land && wish.pool, garage: land && wish.garage, terrace: land && wish.terrace,
    rooms: Object.keys(wish.rooms).length ? wish.rooms : { Bedroom: 2, Bathroom: 1 }
  })
  say('Строю план…')
  const plans = await api.generatePlans(home.id)
  say('Расставляю мебель…')
  await api.furnish(plans[0].id)
  await chat(home.id, commands, say)
  if (has(text, SECOND)) { saveFloors(home.id, [plans[0].id, plans[0].id]); say('2 этаж добавлен.') }
  say('Готово!')
  return home.id
}

async function changeRooms(homeId, wish, text, say) {
  if (!window.confirm(tr('Старые планы и мебель будут удалены. Продолжить?'))) return say('Отменено.')
  say('Изменяю комнаты и строю заново…')
  const home = await api.home(homeId)
  const rooms = { ...home.rooms }
  // «добавь кабинет» прибавляет, «3 спальни» заменяет количество
  for (const [kind, count] of Object.entries(wish.rooms)) rooms[kind] = has(text, ADD) ? (rooms[kind] || 0) + count : count
  const land = home.kind === 'Land'
  await api.updateHome(homeId, {
    name: home.name, kind: home.kind, areaM2: home.areaM2, plotRatio: home.plotRatio, facade: home.facade, budget: home.budget,
    pool: land && (home.pool || wish.pool), garage: land && (home.garage || wish.garage), terrace: land && (home.terrace || wish.terrace), rooms
  })
  const plans = await api.generatePlans(homeId)
  await api.furnish(plans[0].id)
  say('Готово!')
}

// say() показывает сообщение. Возвращает номер нового проекта, если он создан
export async function runVoice(text, homeId, say) {
  const parts = split(text)
  // комнаты из фраз «поставь диван в зал» не считаются новыми комнатами
  const about = parts.filter((s) => !isCommand(s))
  const commands = parts.filter((s) => isCommand(s) && !has(s, SECOND))
  const wish = await api.understand(about.join(', ') || '-')
  const newProject = wish.areaM2 || has(text, 'созда|построй дом|новый проект|нужен проект|нужен дом|лоиҳаи нав')

  if (newProject) return createProject(wish, text, commands, say)
  if (!homeId) return say('Сначала откройте проект или скажите размер участка.')
  if (has(text, SECOND)) {
    const plans = await api.plans(homeId)
    if (!plans.length) return say('Сначала создайте план')
    saveFloors(homeId, [plans[0].id, plans[0].id])
    say('2 этаж добавлен.')
  }
  const rooms = Object.keys(wish.rooms).length > 0
  if (rooms) await changeRooms(homeId, wish, text, say)
  await chat(homeId, commands, say)
  // остальное (привет, цена, помощь) тоже отдаём помощнику
  if (!commands.length && !rooms && !has(text, SECOND)) await chat(homeId, [text], say)
}
