# Notification Preferences Service

Сервис управления предпочтениями уведомлений: единый источник правды о том, какие
типы уведомлений и по каким каналам можно отправлять пользователю. Учитывает
дефолтные настройки, индивидуальные предпочтения, глобальные политики по региону
и quiet hours в таймзоне пользователя.


## Запуск

### 1. Поднять PostgreSQL

```bash
docker compose up -d postgres
```
Для интеграционных тестов есть отдельный контейнер `postgres-test` на порту `5433`:

```bash
docker compose up -d postgres-test
```

### 2. Установить зависимости

```bash
npm install
```

### 3. Применить миграции и сид

```bash
cp .env.example .env
npm run db:migrate
npm run db:seed
```

Сид создаёт:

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
npm run test:unit          # 66 тестов: domain + application через in-memory порты
npm run test:integration   # требует postgres-test на :5433
npm run test               # всё вместе
```

Unit-тесты не требуют ни БД, ни HTTP, ни Docker. Интеграционные тесты используют
реальный Postgres и Fastify (через `inject` — без сетевого слоя).

## API

### `GET /users/:id/preferences`

Возвращает эффективные предпочтения с указанием источника (`default` / `user_override`).

```bash
curl http://localhost:3000/users/user-1/preferences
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

```bash
curl -X POST http://localhost:3000/users/user-1/preferences \
  -H 'content-type: application/json' \
  -d '{
    "preferences": [
      { "notificationType": "marketing_email", "channel": "email", "enabled": false }
    ],
    "quietHours": {
      "enabled": true,
      "start": "22:00",
      "end": "08:00",
      "timezone": "Europe/Amsterdam"
    }
  }'
```

Ответ: `204 No Content`.

### `POST /evaluate`

Возвращает решение и машинно-читаемую причину.

```bash
curl -X POST http://localhost:3000/evaluate \
  -H 'content-type: application/json' \
  -d '{
    "userId": "user-1",
    "notificationType": "marketing_sms",
    "channel": "sms",
    "region": "EU",
    "datetime": "2026-05-21T21:30:00Z"
  }'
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

## Скрипты

| Команда | Что делает |
|---------|-----------|
| `npm run dev` | dev-сервер с hot-reload через tsx |
| `npm run build` | компиляция в `dist/` |
| `npm start` | запуск собранной версии |
| `npm run lint` | ESLint |
| `npm run format` | Prettier |
| `npm run test:unit` | unit-тесты |
| `npm run test:integration` | интеграционные тесты (требует Postgres на :5433) |
| `npm run db:migrate` | накатить миграции |
| `npm run db:migrate:down` | откатить последнюю миграцию |
| `npm run db:seed` | сидинг defaults + policies |
| `npm run db:reset` | reset (down → up → seed) |

## Что я бы добавил для production

- **AuthN/AuthZ** — сейчас API открытый; добавил бы JWT-валидацию через preHandler-хук
  и проверку, что вызывающий сервис имеет право читать/писать для конкретного userId.
- **Audit trail** — отдельная таблица `preference_audit` с записями (userId, change, actor, at).
- **Outbox pattern** — публиковать `PreferencesChanged` событие в Kafka/RabbitMQ при изменении.
- **Rate limiting** — `@fastify/rate-limit` на `/evaluate` (high QPS) и `/preferences` (low QPS).
- **OpenTelemetry** — заменить `NoopMetrics` на OTel SDK, добавить tracing.
- **Admin API** — отдельный namespace для управления `default_preferences` и `global_policies`.
- **Более богатая региональная модель** — сейчас регион enum; в проде нужны субрегионы,
  combinable policies, expiration по дате.
- **Pagination / history** — для audit-таблицы и истории изменений preferences.
- **Contract tests** — Pact или подобный, чтобы потребители API не ломались при изменении схемы.
- **Многоуровневое кэширование** — defaults и global policies меняются редко, имеет смысл
  Redis-cache с инвалидацией через outbox.
- **Liveness/Readiness probes** — отдельный `/ready` с проверкой коннекшна к БД.

## Trade-offs

- **Manual DI** вместо tsyringe/awilix. Для проекта такого размера дополнительная
  библиотека не оправдана; container.ts из ~70 строк читается лучше любого framework-маг.
- **Decorator pattern в виде GoF-обёрток**, а не TypeScript-декораторов. Это даёт
  явную сборку в composition root и не требует `experimentalDecorators`.
- **AsyncLocalStorage для транзакций** — позволяет декоратору быть прозрачным для
  use case. Альтернатива (передавать executor параметром) загрязнила бы порты.
- **EvaluateNotificationOutput не включает `meta`** (например, `policyId`, `quietHoursWindow`).
  Для текущего ТЗ хватает `decision + reason`; добавить мета-поля — одна строка в presenter.
- **`Region` как enum**, не `ISO-3166`. В реальной системе была бы карта стран → регион.
