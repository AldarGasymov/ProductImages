import "dotenv/config";
import { createServer } from "node:http";
import cron from "node-cron";
import { broadcastToGroup, createBot, createWebhookCallback } from "./bot.js";
import { formatQuizPost, formatThemePost } from "./lib/format.js";

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    console.error(`Missing env ${name}`);
    process.exit(1);
  }
  return value;
}

const token = required("TELEGRAM_BOT_TOKEN");
required("GEMINI_API_KEY");
process.env.TELEGRAM_BOT_USERNAME =
  process.env.TELEGRAM_BOT_USERNAME?.replace(/^@/, "") || "PanPrzepraszamBot";

const mode = (process.env.BOT_MODE ?? "polling").toLowerCase();
const bot = createBot(token);

const morningCron = process.env.CRON_MORNING ?? "0 7 * * *";
const eveningCron = process.env.CRON_EVENING ?? "0 18 * * *";

function startSchedules() {
  if (cron.validate(morningCron)) {
    cron.schedule(morningCron, () => {
      void broadcastToGroup(bot, formatThemePost("full")).catch((e) =>
        console.error("morning post failed", e),
      );
    });
    console.log(`Morning cron: ${morningCron} (UTC)`);
  }
  if (cron.validate(eveningCron)) {
    cron.schedule(eveningCron, () => {
      void broadcastToGroup(bot, formatQuizPost()).catch((e) =>
        console.error("evening post failed", e),
      );
    });
    console.log(`Evening cron: ${eveningCron} (UTC)`);
  }
}

async function main() {
  startSchedules();

  if (mode === "webhook") {
    const port = Number(process.env.PORT ?? 3000);
    const secret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
    const handleUpdate = createWebhookCallback(bot);

    const server = createServer(async (req, res) => {
      if (req.method === "GET" && (req.url === "/" || req.url === "/health")) {
        res.writeHead(200, { "content-type": "text/plain" });
        res.end("ok");
        return;
      }
      if (req.method === "POST" && req.url?.startsWith("/telegram/webhook")) {
        if (secret) {
          const header = req.headers["x-telegram-bot-api-secret-token"];
          if (header !== secret) {
            res.writeHead(401).end();
            return;
          }
        }
        try {
          await handleUpdate(req, res);
        } catch (error) {
          console.error("webhook error", error);
          if (!res.headersSent) res.writeHead(500).end();
        }
        return;
      }
      res.writeHead(404).end();
    });

    server.listen(port, () => {
      console.log(`Webhook server on :${port}`);
    });

    const publicUrl = process.env.WEBHOOK_URL?.replace(/\/$/, "");
    if (publicUrl) {
      await bot.api.setWebhook(`${publicUrl}/telegram/webhook`, {
        secret_token: secret || undefined,
        drop_pending_updates: true,
      });
      console.log(`Webhook set to ${publicUrl}/telegram/webhook`);
    } else {
      console.warn("WEBHOOK_URL not set — set webhook manually");
    }
    return;
  }

  try {
    const me = await bot.api.getMe();
    console.log(`Token OK — @${me.username} (id ${me.id})`);
  } catch (error) {
    console.error(
      "Telegram token check failed (getMe). Fix TELEGRAM_BOT_TOKEN in .env:\n" +
        "- copy token again from @BotFather (no spaces, no quotes)\n" +
        "- format looks like 123456789:AAH...\n" +
        "- then save .env and run npm start again",
    );
    console.error(error);
    process.exit(1);
  }

  try {
    await bot.api.deleteWebhook({ drop_pending_updates: true });
  } catch (error) {
    console.warn("deleteWebhook skipped:", error);
  }

  console.log("Starting long polling…");
  await bot.start({
    onStart: (info) => console.log(`Bot @${info.username} running (polling)`),
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
