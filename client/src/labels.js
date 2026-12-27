export const homeKinds = { Land: 'Замин (ҳавлӣ)', Apartment: 'Квартира' }
export const sides = { South: 'Ҷануб', North: 'Шимол', East: 'Шарқ', West: 'Ғарб' }
export const budgets = { Economy: 'Арзон', Standard: 'Стандарт', Premium: 'Гарон' }
export const rooms = {
  Hall: 'Даҳлез', Living: 'Меҳмонхонаи калон (зал)', Kitchen: 'Ошхона', Bedroom: 'Хонаи хоб', Kids: 'Хонаи кӯдакон',
  Guest: 'Меҳмонхона', Office: 'Кабинет', Bathroom: 'Ҳаммом', Storage: 'Анбор'
}
export const products = {
  Sofa: 'Диван', Tv: 'Телевизор', CoffeeTable: 'Мизи қаҳва', Rug: 'Қолин', Fridge: 'Яхдон', Stove: 'Плита', Sink: 'Раковинаи ошхона',
  KitchenCabinet: 'Ҷевони ошхона', DiningTable: 'Мизи хӯрокхӯрӣ', Bed: 'Кат', Wardrobe: 'Шкаф', Nightstand: 'Тумбочка', KidsBed: 'Кати кӯдакона',
  Desk: 'Мизи корӣ', Bookshelf: 'Ҷевони китоб', Toilet: 'Унитаз', Basin: 'Дастшӯяк', Shower: 'Душ', Washer: 'Мошини ҷомашӯӣ',
  ShoeRack: 'Ҷевони пойафзол', Shelf: 'Раф', Dastarkhan: 'Дастархон'
}
export const outdoor = { Pool: 'Ҳавз', Garage: 'Гараж', Terrace: 'Айвон' }
export const surfaces = { Floor: 'Фарш', Wall: 'Девор' }
export const money = (value) => Math.round(value).toLocaleString('ru-RU') + ' сомонӣ'
