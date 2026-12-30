import { Bot } from "grammy";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const WEBAPP_URL = process.env.WEBAPP_URL!;

export const bot = new Bot(process.env.BOT_TOKEN!);

bot.command("start", async (ctx) => {
  await ctx.reply("Добро пожаловать в DadCase! Открывай кейсы — забирай звёзды ⭐", {
    reply_markup: {
      inline_keyboard: [[{ text: "Открыть DadCase", web_app: { url: WEBAPP_URL } }]],
    },
  });
});

bot.on("pre_checkout_query", async (ctx) => {
  await ctx.answerPreCheckoutQuery(true);
});

bot.on("message:successful_payment", async (ctx) => {
  const payment = ctx.message.successful_payment;
  const chargeId = payment.telegram_payment_charge_id;
  const amount = payment.total_amount;
  const payload = payment.invoice_payload;

  const parts = payload.split("_");
  const userId = parseInt(parts[1], 10);

  const existing = await prisma.payment.findUnique({ where: { chargeId } });
  if (existing) return;

  await prisma.$transaction([
    prisma.payment.create({ data: { userId, amount, chargeId } }),
    prisma.user.update({
      where: { id: userId },
      data: { balance: { increment: amount } },
    }),
  ]);

  await ctx.reply(`✅ Баланс пополнен на ${amount} ⭐`);
});

export async function setWebhook(baseUrl: string) {
  await bot.api.setWebhook(`${baseUrl}/webhook`);
}
