# MyHome: тарроҳи хона

Одам мегӯяд, ки чӣ қадар замин ё квартира дорад ва кадом хонаҳо мехоҳад. Барнома планро месозад, дизайн ва мебел мегузорад ва нархи тахминиро ҳисоб мекунад.

## Чӣ мекунад
- **Матнро мефаҳмад:** «6 сотих, ҳавз, 3 спални, 2 туалет» бо тоҷикӣ, русӣ, англисӣ ва ҳарфҳои лотинӣ
- **Маслиҳати оилавӣ:** чанд нафаред, кӯдак ё пиронсол ҳаст, ва барнома мегӯяд, ки чанд хона лозим аст
- **То 3 варианти план** бо баҳои **офтоб** (аз рӯи тарафи хона) ва **роҳатӣ**
- **Девори байни хонаҳоро кӯчондан** бо санҷиши қоидаҳо
- **4 услуб:** замонавӣ, классикӣ, миллӣ, скандинавӣ
- **Мебел** худкор меҷойгирад: дарро намебандад, рӯи ҳам намеояд
- **Нархи тахминӣ** ва марҳилаҳои сохтмон бо се буҷет
- **Овоздиҳии оила:** пайвандро мефиристед, хешовандон бе қайдгирӣ ба планҳо баҳо медиҳанд
- **Чат** бо се забон: «диванро кабуд кун», «бекор кун»

## Оғоз
**Бо Docker:**
```
docker compose up --build
```
**Бе Docker барои API** (.NET 10 SDK лозим аст):
```
docker compose up -d db
dotnet run --project WebAPI
```
Кушоед: http://localhost:5270/swagger

Бори аввал дар лог як сатри `fail ... __EFMigrationsHistory` мебарояд. Ин хато нест: база ҳанӯз холӣ аст.

**Тестҳо:** `dotnet test` (тақрибан ним дақиқа, чунки 600 хонаи тасодуфӣ месозад)

## Фронтенд (React, 2D ва 3D)
```
cd client
npm install
npm run dev
```
Кушоед: http://localhost:5173 (backend бояд кор кунад). Муфассал: [client/README.md](client/README.md)

## Ҳисобҳои намоишӣ (танҳо Development), парол `demo123`
| Нақш | Email |
|---|---|
| Админ | admin@myhome.tj |
| Одам | demo@myhome.tj |

## Намоиш дар Swagger
1. `POST /auth/login` → токенро нусха кунед → **Authorize**
2. `POST /helpers/understand` бо матни худатон
3. `POST /homes`, намуна:
```json
{ "name": "Ҳавлии мо", "kind": "Land", "areaM2": 600, "plotRatio": 1.5, "facade": "South", "budget": "Standard",
  "pool": true, "garage": true, "terrace": true, "rooms": { "Bedroom": 3, "Bathroom": 2 } }
```
4. `POST /homes/{id}/plans` → 3 вариант
5. `POST /plans/{id}/theme/national`, баъд `POST /plans/{id}/furnish`
6. `GET /plans/{id}/cost`
7. `POST /homes/{id}/chat` → `{ "text": "диванро кабуд кун" }`

## Сохтор
| Лоиҳа | Вазифа |
|---|---|
| `Domain` | Models, Filters, интерфейсҳои репозиторий, алгоритми план ва мебел |
| `Application` | DTOs, Interfaces, Mappers, Responses, Service |
| `Infrastructure` | EF Core, PostgreSQL, Repositories, Identity, JWT, Gemini |
| `WebAPI` | Controllers, Middlewares, Filters, Seeder, Swagger |
| `Tests` | xUnit |
| `client` | React: саҳифаҳо, 2D план, 3D намуд |

## AI (ихтиёрӣ)
Бе калид чат фармонҳои оддиро мефаҳмад. Барои Gemini пеш аз оғоз тағйирёбандаи муҳити `Gemini__ApiKey`-ро гузоред. Калидро ба Git нанависед.

## Муҳим
Ҳамаи нархҳо **намунавӣ** ҳастанд. План барои ғоя аст, пеш аз сохтмон меъмор бояд онро тасдиқ кунад. Барои Production `Jwt__Key` (на кам аз 32 аломат) ва пароли нави база лозим аст.
