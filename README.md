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
 '{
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
'{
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