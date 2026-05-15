# Микросервисы: NestJS + RabbitMQ + Telegram

Три NestJS-приложения в одном репозитории:

- **producer-service**
REST API (`POST /events`), публикация доменных событий в RabbitMQ.

- **consumer-service**
сервис обработки очереди доменных событий, публикация в очередь уведомлений **notify**.

- **telegram-service**
сервис обработки очереди **notify**, вызов Telegram Bot API.

## Требования

- Node.js 20+
- npm 10+
- Docker и Docker Compose (для контейнерного запуска)

## Быстрый старт (Docker)

1. Задайте токен бота (получите у [@BotFather](https://t.me/BotFather)) и chat id (получите у [@Getmyid_bot](https://t.me/get_id_bot) ):

Скопировать example.env
```bash
cp example.env .env
```

Заполнить поля TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID в файле .env данными полученными у ботов

2. Запуск:

```bash
docker compose up --build
```

3. Отправка тестового события:

```bash
curl -s -X POST http://localhost:3000/events \
  -H "Content-Type: application/json" \
  -d '{"eventType":"Demo.Event","payload":{"hello":"world"}}'
```

4. Swagger producer: http://localhost:3000/docs  

5. RabbitMQ Management UI: http://localhost:15672 (guest / guest)

## Топология RabbitMQ

- Exchange `app.events` (topic), очередь `events.queue`, DLX `app.events.dlx`, DLQ `events.dlq`.
- Exchange `app.notify` (topic), очередь `notify.queue`, DLX `app.notify.dlx`, DLQ `notify.dlq`.

Имена заданы в пакете `@app/shared-contracts`.

## Тесты

```bash
npm test
npm run test:e2e
```
