# MyHome: фронтенд (React)

## Нужно
- Node.js 22 (https://nodejs.org)
- Backend на http://localhost:5270

## Запуск
Терминал 1 (backend, из главной папки):
```
docker compose up -d db
dotnet run --project WebAPI
```
Терминал 2 (фронтенд):
```
cd client
npm install
npm run dev
```
Откройте http://localhost:5173

Вход: `demo@myhome.tj` или `admin@myhome.tj`, пароль `demo123`.

## Что есть
- Проекты: мастер из 3 шагов, заполнение по тексту, совет по составу семьи
- Редактор: **2D план**, **3D модель** (день и вечер), **прогулка** по дому, участок
- Комнаты, мебель, стили, помощник, смета, голосование семьи, печать в PDF
- Каталог и пользователи (для админа)

## Структура
| Где | Что |
|---|---|
| `src/api.js` | Все запросы к backend |
| `src/pages` | Страницы |
| `src/panels` | Панели редактора |
| `src/scene` | 2D, 3D и прогулка |
| `src/styles.css` | Дизайн |
