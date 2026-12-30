export const homeKinds = { Land: 'Участок с домом', Apartment: 'Квартира' }
export const sides = { South: 'Юг', North: 'Север', East: 'Восток', West: 'Запад' }
export const budgets = { Economy: 'Эконом', Standard: 'Стандарт', Premium: 'Премиум' }
export const rooms = {
  Hall: 'Прихожая', Living: 'Гостиная (зал)', Kitchen: 'Кухня', Bedroom: 'Спальня', Kids: 'Детская',
  Guest: 'Гостевая', Office: 'Кабинет', Bathroom: 'Ванная', Storage: 'Кладовая', Gym: 'Спортзал'
}
export const products = {
  Sofa: 'Диван', Tv: 'Телевизор', CoffeeTable: 'Журнальный столик', Rug: 'Ковёр', Fridge: 'Холодильник', Stove: 'Плита', Sink: 'Кухонная мойка',
  KitchenCabinet: 'Кухонный шкаф', DiningTable: 'Обеденный стол', Bed: 'Кровать', Wardrobe: 'Шкаф', Nightstand: 'Тумбочка', KidsBed: 'Детская кровать',
  Desk: 'Рабочий стол', Bookshelf: 'Книжная полка', Toilet: 'Унитаз', Basin: 'Раковина', Shower: 'Душ', Washer: 'Стиральная машина',
  ShoeRack: 'Обувная полка', Shelf: 'Стеллаж', Dastarkhan: 'Дастархан',
  Treadmill: 'Беговая дорожка', ExerciseBike: 'Велотренажёр', BenchPress: 'Скамья со штангой', DumbbellRack: 'Стойка с гантелями',
  PunchingBag: 'Боксёрская груша', YogaMat: 'Коврик для йоги', PullUpBar: 'Турник', TennisTable: 'Теннисный стол'
}
export const outdoor = { Pool: 'Бассейн', Garage: 'Гараж', Terrace: 'Терраса' }
export const surfaces = { Floor: 'Пол', Wall: 'Стены' }
export const money = (value) => Math.round(value).toLocaleString('ru-RU') + ' сомони'
export const roles = { User: 'Пользователь', Admin: 'Администратор' }
