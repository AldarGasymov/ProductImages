# Polski Club

Telegram study bot for a small A2 Polish group: daily theme, discussion prompts, evening quiz, DM speaking practice, and a light weekly ranking.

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

## Local loop

```bash
cd polski-club
npx @grok/agent-sdk@0.7.10 validate --dir .
npx tsc --noEmit
npx @grok/agent-sdk@0.7.10 tool call get_daily_theme --dir . --input '{}'
```

Webhook path (after deploy / local serve):

`POST /v1/channels/telegram/webhook`

Set Telegram webhook with the same `secret_token` as `TELEGRAM_WEBHOOK_SECRET`.

## Commands

- `/start` — welcome
- `/tema` — today's theme
- `/quiz` — mini quiz
- `/slownik` — weak words (DM)
- `/ranking` — weekly points
- `/pomoc` — help
