// Понимает, что человек сказал голосом, и делает это
import { api } from '../api.js'
import { buildUpper, defaultUpper } from '../plan/UpperFloor.jsx'
import { tr } from '../i18n/index.js'

const has = (text, words) => new RegExp(`(^|[^а-яёӣӯҳқғҷ])(${words})`, 'i').test(text)
const ADD = 'добав|постав|установ|принес|повес|положи|вставь|илова|гузор'
const CHANGE = `${ADD}|убер|убра|удал|выброс|выкин|вынес|сними|снять|очисти|сдела|покрас|перекрас|отмен|нест|тоза|бекор|ранг`
const THINGS = 'диван|телевизор|тв |шкаф|софа|софу|кушетк|тахт|телик|плазм|палас|дорожк|морозильн|духовк|печь|печк|комод|гардероб|сервант|шифон|матрас|колыбел|люльк|гаҳвора|парт|полочк|этажерк|стиралк|дегдон|кроват|холодильник|плит|ковер|ковёр|ковр|тумбочк|стол(?!ов)|стиральн|дастарх|полк|стен|ҷевон|кат|қолин|яхдон|миз|девор|мойк|гарнитур|раковин|умывальник|унитаз|душ|обувн|обувниц|стеллаж|телек|бегов|велотренаж|тренажер(?!н)|тренажёр(?!н)|гантел|гир[яиюь]|штанг|скамь|скамейк|груш|турник|перекладин|брусь|йог|теннис|боксерск|боксёрск'
// слова о самом доме: участок, площадь, комнаты
const HOUSE = 'дом|участ|замин|ҳавли|сот|квадрат|метр|гектар|квартир|гараж|бассейн|ҳавз|террас|айвон|спал|туалет|ванн|ҳаммом|гостев|меҳмон|детск|кабинет|кладов|прихож|кухн|ошхона|хона|зал|уборн|санузел|санузл|чулан|подсобк|холл|офис|салон|спортзал|спорт|фитнес|качалк|тренажерн|тренажёрн|стоянк|парковк|беседк|крыльц|купальн|столов|для (ребенка|детей|гостей)'
const SECOND = '2 этаж|второй этаж|втором этаже|два этажа|двухэтаж|наверху|сверху|ошёнаи 2|ошёнаи дуюм|дуошёна|ду ошёна|дар боло'
// всё, что сказано после этих слов, — про комнаты 2 этажа
const UPPER = /(на (2|втором|второй) этаже?(?![а-я])|наверху|сверху|дар ошёнаи (2|дуюм)|дар боло)/i
const OTHER = 'стил|услуб|сколько|стоит|цен|солнц|площад|нарх|чанд'

// вопрос: на него отвечает помощник, комнаты и планы не меняются
const QUESTION = /^(а )?(как|какой|какая|какое|какую|какие|что|почему|зачем|можно ли|нужен ли|где|когда|чем|сколько|посоветуй|расскажи|объясни|чӣ|чаро|оё)(?![а-яёӣӯҳқғҷ])|посоветуй|что лучше|как лучше|маслиҳат|\?\s*$/i

// «диван и телевизор в зал» → отдельные фразы с глаголом в каждой
export function split(text) {
  let thing = ''
  const parts = text.split(/[,.;!?](?!\d)| и | а также | а | потом | затем | ва | баъд /i).map((s) => s.trim()).filter(Boolean).map((part) => {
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

const ROOM = 'спал|детск|гостев|зал|гостин|кухн|столов|ванн|туалет|санузел|кабинет|офис|кладов|прихож|холл|спортзал|спорт зал'

// «сделай спальню 20 квадратов», «увеличь кухню на 3 метра» — меняется площадь комнаты
export function isResize(phrase) {
  const s = phrase.replace(new RegExp(SECOND, 'gi'), ' ')
  if (!has(s, ROOM) || has(s, 'участ|дом|квартир|сот|созда|построй|проект')) return false
  // «3 спальни 100 квадратов» — это про весь дом
  if (/\d+\s*(та\s*)?(спал|детск|гостев|ванн|туалет|кабинет)/i.test(s)) return false
  return /\d\s*(кв|м2|м²|метр)/i.test(s) || /(увелич|уменьш|измени|поменя|сдела|расшир).*\s(до|на)\s+\d/i.test(s)
}

// фраза для помощника (мебель, цвет, стиль, площадь комнаты), а не для плана дома
const isCommand = (s) => isResize(s) || has(s, THINGS) || (has(s, `${CHANGE}|${OTHER}`) && !has(s, HOUSE))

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

async function createProject(wish, upper, text, commands, say) {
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
  let plans = await api.generatePlans(home.id)
  if (upper && land) {
    plans = await api.setUpper(home.id, upper)
    say('2 этаж добавлен.')
  }
  say('Расставляю мебель…')
  // мебель 1 этажа; 2 этаж расставляется вместе с ним
  await api.furnish(plans.find((p) => p.floor === 1).id)
  await chat(home.id, commands, say)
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
  await api.furnish(plans.find((p) => p.floor === 1).id)
  say('Готово!')
}

// say() показывает сообщение. Возвращает номер нового проекта, если он создан
export async function runVoice(spoken, homeId, say) {
  if (homeId && QUESTION.test(spoken.trim())) return chat(homeId, [spoken], say)
  // обычную речь Gemini переписывает в понятные фразы; без ключа текст не меняется
  const text = await api.simplify(spoken).catch(() => spoken)
  if (text !== spoken) say(`Понял так: ${text}`)
  const parts = split(text)
  const from = parts.findIndex((s) => UPPER.test(s))
  const isUpper = (i) => from >= 0 && i >= from
  // комнаты из фраз «поставь диван в зал» не считаются новыми комнатами
  const about = parts.filter((s, i) => !isCommand(s) && !isUpper(i))
  const upperAbout = parts.filter((s, i) => !isCommand(s) && isUpper(i)).map((s) => s.replace(UPPER, ''))
  // мебель наверху: помощник должен знать, что это 2 этаж
  const commands = parts.map((s, i) => (isUpper(i) && (has(s, THINGS) || isResize(s)) && !UPPER.test(s) ? `${s} на 2 этаже` : s))
    .filter((s) => isCommand(s) && (has(s, THINGS) || isResize(s) || !has(s, SECOND)))

  const wish = await api.understand(about.join(', ') || '-')
  const upperRooms = upperAbout.length ? (await api.understand(upperAbout.join(', ') || '-')).rooms : {}
  // «поставь кровать на втором этаже» — это про мебель, а не просьба строить этаж
  const second = parts.some((s) => has(s, SECOND) && !(isResize(s) || (isCommand(s) && has(s, THINGS))))
  const hasUpperRooms = Object.keys(upperRooms).length > 0

  const newProject = wish.areaM2 || has(text, 'созда|построй дом|новый проект|нужен проект|нужен дом|лоиҳаи нав')
  if (newProject) {
    // «гостевая 25 квадратов» в новом доме: сначала комната должна появиться
    const sized = parts.filter(isResize).join(', ').replace(/\d+(?:[.,]\d+)?\s*(кв\S*|м2|м²|метр\S*)?/gi, ' ')
    const extra = sized ? Object.keys((await api.understand(sized)).rooms) : []
    if (extra.length) {
      const rooms = Object.keys(wish.rooms).length ? { ...wish.rooms } : { Bedroom: 2, Bathroom: 1 }
      for (const kind of extra) rooms[kind] = rooms[kind] || 1
      wish.rooms = rooms
    }
    return createProject(wish, second ? (hasUpperRooms ? upperRooms : defaultUpper) : null, text, commands, say)
  }
  if (!homeId) return say('Сначала откройте проект или скажите размер участка.')

  const rooms = Object.keys(wish.rooms).length > 0
  if (rooms) await changeRooms(homeId, wish, text, say)
  if (second) {
    const home = await api.home(homeId)
    const built = Object.keys(home.upperRooms).length > 0
    if (built && !hasUpperRooms) say('2 этаж уже есть.')
    else if (!built || window.confirm(tr('Мебель на 2 этаже будет расставлена заново. Продолжить?'))) {
      // «добавь наверху кабинет» прибавляет к тому, что есть
      const next = built && has(text, ADD) ? { ...home.upperRooms } : {}
      for (const [kind, count] of Object.entries(hasUpperRooms ? upperRooms : defaultUpper)) next[kind] = (next[kind] || 0) + count
      await buildUpper(homeId, next)
      say('2 этаж добавлен.')
    }
  }
  await chat(homeId, commands, say)
  // остальное (привет, цена, помощь) тоже отдаём помощнику
  if (!commands.length && !rooms && !second) await chat(homeId, [text], say)
}
