# Polski Club

Telegram study bot for a small A2 Polish group: daily theme, discussion prompts, evening quiz, DM speaking practice, and a light weekly ranking.

## Content

`bot/lib/topics.ts` holds **42 curated A2 themes** (~6 weeks before the cycle repeats). Each theme has phrases (PL+RU), discussion prompts, and quiz hints.

## What it does

- Morning: posts today's theme + phrases + discussion questions + tomorrow teaser
- Evening: posts a short theme-linked quiz
- Group + DM: answers commands and practice messages
- Tracks weekly points and weak words in agent KV storage

## Secrets / env

| Name | Purpose |
| --- | --- |
| `TELEGRAM_BOT_TOKEN` | Bot API token from @BotFather |
| `TELEGRAM_WEBHOOK_SECRET` | Random secret; set as Telegram `secret_token` |
| `TELEGRAM_BOT_USERNAME` | Bot username without `@` (mention detection in groups) |
| `TELEGRAM_GROUP_CHAT_ID` | Optional; otherwise learned from the first handled group message |

## How to launch (checklist)

1. Create a bot with [@BotFather](https://t.me/BotFather) → copy the token.
2. Generate a long random `TELEGRAM_WEBHOOK_SECRET` (password manager / `openssl rand -hex 32`).
3. Deploy this agent (`slug`: `polski-club`, `agentDir`: `polski-club`) and set the four env secrets above.
4. Point Telegram webhook at:
   `https://<your-agent-host>/v1/channels/telegram/webhook`
   with the same `secret_token` as `TELEGRAM_WEBHOOK_SECRET`.
5. Add the bot to your group, send `/tema` (or any command) once so it can learn the chat id — or set `TELEGRAM_GROUP_CHAT_ID` manually.
6. In DMs: `/start`. In group: commands, @mention, or reply to the bot.

## Local loop

```bash
cd polski-club
npx @grok/agent-sdk@0.7.10 validate --dir .
npx tsc --noEmit
npx @grok/agent-sdk@0.7.10 tool call get_daily_theme --dir . --input '{}'
```

## Commands

- `/start` — welcome
- `/tema` — today's theme
- `/quiz` — mini quiz
- `/slownik` — weak words (DM)
- `/ranking` — weekly points
- `/pomoc` — help
