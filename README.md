# Notification Preferences Service

Сервис управления предпочтениями уведомлений: единый источник правды о том, какие
типы уведомлений и по каким каналам можно отправлять пользователю. Учитывает
дефолтные настройки, индивидуальные предпочтения, глобальные политики по региону
и quiet hours в таймзоне пользователя.

## Технологии

- **Node.js 20+** / **TypeScript 5** в строгом режиме
- **Fastify** — HTTP-слой
- **Kysely** + **pg** — типобезопасный query builder без декораторов и codegen
- **Zod** — валидация на границе HTTP
- **Luxon** — корректная работа с IANA-таймзонами
- **Pino** — структурированные логи
- **Vitest** — unit + integration тесты

## Архитектура

Гексагональная архитектура со строгой изоляцией слоёв.

```
src/
  domain/              Чистая бизнес-логика. Никаких импортов из других слоёв.
  application/         Use cases + порты + декораторы. Зависит только от domain.
  infrastructure/      Реализации портов: Postgres, Pino, Kysely. Зависит от application + domain.
  presentation/        Fastify-роуты, Zod-схемы, presenters, error mapper.
  composition/         Сборка зависимостей (manual DI).
  main.ts              Точка входа.
```

Ключевые правила, которые соблюдаются автоматически (см. final-checks ниже):
- `domain/` не импортирует ничего из `application/`, `infrastructure/`, `presentation/`.
- `application/` не импортирует Fastify, Kysely, pg или другие инфраструктурные пакеты.
- `process.env` читается ровно один раз — в [`src/infrastructure/config/env.ts`](src/infrastructure/config/env.ts).
- В коде нет комментариев и нет `any`.

### Где применён Bridge

Абстракция [`PreferenceStateReader`](src/application/ports/preference-state-reader.port.ts)
отделяет алгоритм принятия решения от источника данных. У неё две реализации:

- [`PostgresPreferenceStateReader`](src/infrastructure/database/repositories/postgres-preference-state-reader.ts) —
  параллельный fetch defaults + overrides + global policy + quiet hours, сборка через `PreferenceResolver`.
- [`InMemoryPreferenceStateReader`](tests/unit/helpers/in-memory-preference-state-reader.ts) —
  имитация на in-memory мапах для unit-тестов use case без БД.

[`EvaluateNotificationUseCase`](src/application/use-cases/evaluate-notification.use-case.ts) зависит
только от интерфейса. Заменить источник данных (добавить кэш, заменить БД) можно без
изменений в алгоритме принятия решения и без правок use case.

### Где применён Decorator

Все декораторы реализуют тот же `UseCase<TInput, TOutput>` и собираются в
[композитном корне](src/composition/container.ts):

- [`LoggingEvaluateNotificationUseCase`](src/application/decorators/logging-evaluate-notification.decorator.ts) —
  логирует userId, type, channel, region, decision, reason.
- [`LoggingUpdateUserPreferencesUseCase`](src/application/decorators/logging-update-user-preferences.decorator.ts) —
  логирует факт изменения настроек.
- [`MetricsEvaluateNotificationUseCase`](src/application/decorators/metrics-evaluate-notification.decorator.ts) —
  инкрементирует счётчик allow/deny.
- [`TransactionalUpdateUserPreferencesUseCase`](src/application/decorators/transactional-update-user-preferences.decorator.ts) —
  оборачивает изменение в транзакцию через [`KyselyTransactionManager`](src/infrastructure/database/kysely-transaction-manager.ts).

Транзакционность реализована через `AsyncLocalStorage` ([transaction-context.ts](src/infrastructure/database/transaction-context.ts)) —
репозитории не знают о декораторе, но автоматически используют активную транзакцию,
если она запущена. Контроллер получает уже обёрнутый use case через интерфейс и
ничего не знает о наличии декораторов.

### Идемпотентность

Идемпотентность обеспечивается на двух уровнях:

- **БД** — уникальные constraints на `(user_id, notification_type, channel)` для overrides,
  на `user_id` для quiet hours, на `(notification_type, channel, region)` для policies.
  Запись через `INSERT ... ON CONFLICT DO UPDATE`.
- **Application** — `UpdateUserPreferencesUseCase` использует `upsertMany`, повторный
  вызов с тем же телом не создаёт лишних строк и не меняет состояние.

## Запуск

### 1. Поднять PostgreSQL

```bash
docker compose up -d postgres
```

Контейнер слушает `localhost:5432`. Учётка по умолчанию (см. `docker-compose.yml`):
`notifications/notifications`.

Для интеграционных тестов есть отдельный контейнер `postgres-test` на порту `5433`:

```bash
docker compose up -d postgres-test
```

### 2. Установить зависимости

```bash
npm install
```

### 3. Применить миграции и сидинг

```bash
cp .env.example .env
npm run db:migrate
npm run db:seed
```

Сидинг создаёт:

- `transactional_email / email` — enabled (всегда нужно доставлять)
- `marketing_email / email` — disabled (privacy-friendly default)
- `marketing_sms / sms` — disabled (SMS дорогие, privacy)
- `marketing_push / push` — enabled (низкая стоимость доставки, ожидаемый канал)
- глобальная политика: `marketing_sms / sms / EU` — запрещено (типичное compliance-ограничение)

### 4. Запустить сервис

```bash
npm run build 
npm start
```

`http://localhost:3000`. Эндпоинт `/health` возвращает `{ "status": "ok" }`.

## Тесты

```bash
npm run test:unit         
npm run test:integration   # требует postgres-test на :5433
npm run test              
```

## API

### `GET /users/:id/preferences`

Возвращает эффективные предпочтения с указанием источника (`default` / `user_override`).

```bash
GET http://localhost:3000/users/user-1/preferences
```

```json
{
  "userId": "user-1",
  "preferences": [
    {
      "notificationType": "transactional_email",
      "channel": "email",
      "enabled": true,
      "source": "default"
    },
    {
      "notificationType": "marketing_email",
      "channel": "email",
      "enabled": false,
      "source": "default"
    }
  ],
  "quietHours": null
}
```

### `POST /users/:id/preferences`

Принимает блоки `preferences` и/или `quietHours`. Идемпотентно.

```json
{
    "preferences": [
      { "notificationType": "marketing_email", "channel": "email", "enabled": false }
    ],
    "quietHours": {
      "enabled": true,
      "start": "22:00",
      "end": "08:00",
      "timezone": "Europe/Amsterdam"
    }
  }
```

Ответ: `204 No Content`.

### `POST /evaluate`

Возвращает решение и машинно-читаемую причину.

```json
{
    "userId": "user-1",
    "notificationType": "marketing_sms",
    "channel": "sms",
    "region": "EU",
    "datetime": "2026-05-21T21:30:00Z"
  }
```

```json
{ "decision": "deny", "reason": "blocked_by_global_policy" }
```

Возможные причины:

- `allowed`
- `disabled_by_user_preference`
- `disabled_by_default_preference`
- `blocked_by_global_policy`
- `blocked_by_quiet_hours`
- `invalid_request` (для невалидного ввода)

### Порядок принятия решения

1. Глобальная политика по `(type, channel, region)`. Если запрещает — `deny`.
2. Индивидуальная настройка пользователя (overrides). Если её нет — дефолт.
   Если итоговая настройка `enabled: false` — `deny` с указанием источника.
3. Quiet hours для не-транзакционных уведомлений. Транзакционные пропускаются всегда.
4. Иначе — `allow`.



## Что я бы добавил в дальнейшем

- **Auth** — добавил бы JWT-валидацию через preHandler-хук
  и проверку, что вызывающий сервис имеет право читать/писать для конкретного userId.
- **Audit table** — отдельная таблица `preference_audit` с записями (userId, change, actor, at).
- **Outbox pattern** — публиковать `PreferencesChanged` событие в очередь при изменении.
- **Rate limiting** —  на `/evaluate` (high QPS) и `/preferences` (low QPS).
- **Admin API** —  Админ панелька для управления `default_preferences` и `global_policies`.
- **Более богатая региональная модель** — сейчас регион enum, в проде можно субрегионы, районы и тд
- **Pagination / history** — для audit-таблицы и истории изменений preferences.
- **Контракты** — чтобы потребители API не ломались при изменении схемы.
- **Кэширование** — Redis
