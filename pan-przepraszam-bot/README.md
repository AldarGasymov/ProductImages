# Pan Przepraszam Bot (вариант B)

Обычный Telegram-бот для клуба A2: **Grammy + Google Gemini (free)**.  
Бот **понимает русский язык**, **отвечает по-польски** (короткий глянец на русском в скобках). Без страновых ассоциаций с РФ.  
Не нужен Cursor Teams. ПК не обязан быть включён — деплой на бесплатный хостинг.

## Возможности

- **Два режима** (`/tryb`): индивидуальный (курс 20 уроков A1→A2) и групповой (тема дня + обсуждение)
- 42 темы дня + `/frazy <тема>` (топ-10 фраз и ключевые слова)
- **Группа** = общие задания и обсуждение между людьми  
- **Личка** = уроки, ответы, квиз с кнопками, одно слово, правки (кнопка «➡️ в DM» под постом)
- `/glos`, voice STT в DM, очки и слабые слова
- Утро/вечер по cron (UTC)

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
4. В личке боту: `/start` → выбрать режим  
5. Индивидуально: `/lekcja` · `/cwicz` · `/dalej`  
6. Группа: добавьте бота → `/tema`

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
| `/start` | приветствие + выбор режима |
| `/tryb` | индивидуальный или групповой |
| `/lekcja [N]` | урок курса (1–20), только DM |
| `/dalej` | следующий урок |
| `/cwicz` | тренировка к текущему уроку |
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
