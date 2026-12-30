# 🏠 MyHome — проектирование дома

Сайт, который по площади участка и пожеланиям семьи строит план дома, расставляет мебель, показывает дом в 3D и считает примерную цену.

![3D-вид дома](docs/3d.png)

## Возможности
- Вход и регистрация, роли: пользователь и администратор
- Разбор пожеланий обычным текстом («6 соток, гараж, 3 спальни»)
- До 3 вариантов плана дома
- 2D-план: перетаскивание мебели, перенос стен, скачивание картинкой
- 3D-вид и прогулка по дому
- 2 этаж со своими комнатами и лестницей (сохраняется в базе и входит в цену)
- Выбор крыши, цвета стен и забора в 3D
- В прогулке двери открываются и закрываются (клавиша E)
- Стили, мебель, команды помощнику («сделай диван синим»)
- Примерная цена и этапы строительства

## Технологии
| Часть | Что используется |
|---|---|
| Backend | ASP.NET Core Web API (.NET 10), Entity Framework Core, PostgreSQL, JWT, Clean Architecture |
| Frontend | React 19, Vite, React Router, Three.js, React Three Fiber |

## Запуск
Нужны: .NET 10 SDK, Node.js 22, Docker Desktop.

```bash
git clone https://github.com/sattorov-it/MyHome.git
cd MyHome
docker compose up -d db
dotnet run --project WebAPI
```

Во втором терминале:

```bash
cd MyHome/front
npm install
npm run dev
```

Откройте http://localhost:5173 (API: http://localhost:5270/swagger).

Демо-вход: `demo@myhome.tj`, пароль `demo123`. Администратор создаётся из переменных `Admin__Email` и `Admin__Password`.

## Структура проекта
| Папка | Что внутри |
|---|---|
| `Domain` | модели и алгоритм плана |
| `Application` | сервисы и DTO |
| `Infrastructure` | база данных и репозитории |
| `WebAPI` | контроллеры и настройки |
| `Tests` | тесты |
| `front` | фронтенд на React |
