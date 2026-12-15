# Pan Przepraszam Bot (вариант B)

Обычный Telegram-бот для клуба A2: **Grammy + Google Gemini (free)**.  
Группа русскоязычная: бот **понимает русский**, **отвечает по-польски** (короткий русский глянец в скобках).  
Не нужен Cursor Teams. ПК не обязан быть включён — деплой на бесплатный хостинг.

## Возможности

- 42 темы дня (фразы PL/RU, обсуждение, тизер на завтра)
- `/tema`, `/glos` (audio wymowy), `/quiz`, `/ranking`, `/slownik`, `/pomoc`
- Группа + личка (в группе — команды / @бот / reply)
- Утро/вечер по cron (UTC)
- Мягкие правки через Gemini
- Очки и слабые слова в `data/store.json`

## Быстрый старт (локально, Windows)

1. Установите [Node.js 22+](https://nodejs.org/)
2. Скопируйте `.env.example` → `.env` и заполните:
   - `TELEGRAM_BOT_TOKEN` — от BotFather  
   - `GEMINI_API_KEY` — [Google AI Studio](https://aistudio.google.com/apikey) (бесплатно)  
   - `TELEGRAM_BOT_USERNAME=PanPrzepraszamBot`  
   - `BOT_MODE=polling`
3. В папке проекта:
   ```bash
   npm install
   npm start
   ```
4. В личке боту: `/start` → `/tema`  
5. Добавьте бота в группу → `/tema`

## Бесплатный хостинг 24/7 (Render)

1. Залейте репозиторий на GitHub (эта папка `pan-przepraszam-bot`).
2. [Render](https://render.com) → New → **Web Service** → этот repo, root directory `pan-przepraszam-bot`.
3. Build: `npm install`  
   Start: `npm start`  
   Instance: Free.
4. Environment:
   - `TELEGRAM_BOT_TOKEN`
   - `GEMINI_API_KEY`
   - `TELEGRAM_BOT_USERNAME=PanPrzepraszamBot`
   - `BOT_MODE=webhook`
   - `WEBHOOK_URL=https://ВАШ-СЕРВИС.onrender.com`
   - `TELEGRAM_WEBHOOK_SECRET=` длинная случайная строка
   - `PORT=3000` (Render задаст сам — можно не трогать)
5. После деплоя бот сам вызовет `setWebhook` на `/telegram/webhook`.
6. Добавьте бота в группу, напишите `/tema`.

> Free Render «засыпает» без трафика (~15 мин). Первый запрос после сна может занять 30–60 сек. Для стабильнее — Oracle Always Free VM с тем же `npm start` в `polling` или `webhook` + nginx.

## Команды

| Команда | Что делает |
| --- | --- |
| `/start` | приветствие |
| `/tema` | тема дня (готовая ротация) |
| `/frazy <тема>` | топ-10 ходовых фраз + ключевые слова |
| `/glos` | озвучка фраз дня (MP3, польский голос) |
| *(диалог)* | каждый ответ коуча дублируется аудио (`VOICE_REPLY=always`) |
| *(voice)* | голосовые в личке (и reply в группе) → распознавание → ответ |
| `/quiz` | вопрос с кнопками A/B/C |
| `/pisz` | впиши одно польское слово |
| `/ranking` | очки недели |
| `/slownik` | слабые слова (личка) |
| `/pomoc` | справка |

## Безопасность

- Токен и Gemini-ключ только в `.env` / secrets хостинга, не в чат.
- Webhook secret в заголовке Telegram.
- Бота не публикуйте в каталогах — только ваша группа.
