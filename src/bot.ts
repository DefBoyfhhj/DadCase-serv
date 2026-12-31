import { Bot } from "grammy";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const WEBAPP_URL = process.env.WEBAPP_URL!;
const ADMIN_ID = Number(process.env.ADMIN_ID || 0); // твой telegram id

export const bot = new Bot(process.env.BOT_TOKEN!);

// /start
bot.command("start", async (ctx) => {
  await ctx.reply("💎 DadCase — открывай кейсы, забирай звёзды ⭐\nБесплатный кейс раз в 24 часа!", {
    reply_markup: {
      inline_keyboard: [[{ text: "🚀 Открыть DadCase", web_app: { url: WEBAPP_URL } }]],
    },
  });
});

// /admin — команда для тебя (владельца)
bot.command("admin", async (ctx) => {
  if (ctx.from?.id !== ADMIN_ID) return;
  await ctx.reply("Админ-панель:\n/addstars <telegram_id> <amount> — начислить звёзды\n/setadmin — показать твой ID");
});

bot.command("setadmin", async (ctx) => {
  if (ctx.from?.id !== ADMIN_ID) return;
  await ctx.reply(`Твой Telegram ID: ${ctx.from?.id}\nADMIN_ID=${ctx.from?.id}`);
});

bot.command("addstars", async (ctx) => {
  if (ctx.from?.id !== ADMIN_ID) return;
  const args = ctx.match.split(" ");
  const tgId = BigInt(args[0]);
  const amount = parseInt(args[1], 10);
  if (!args[0] || !amount) return ctx.reply("Формат: /addstars <telegram_id> <amount>");

  const user = await prisma.user.findUnique({ where: { telegramId: tgId } });
  if (!user) return ctx.reply("Пользователь не найден");

  await prisma.user.update({
    where: { id: user.id },
    data: { balance: { increment: amount } },
  });
  await ctx.reply(`✅ Начислено ${amount} ⭐ пользователю ${tgId}`);
});

// pre_checkout
bot.on("pre_checkout_query", async (ctx) => {
  await ctx.answerPreCheckoutQuery(true);
});

// payment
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

  // Уведомление тебе (владельцу) о пополнении
  if (ADMIN_ID) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    await bot.api.sendMessage(
      ADMIN_ID,
      `💰 Пополнение!\nПользователь: ${user?.username || user?.firstName || userId} (id: ${user?.telegramId})\nСумма: ${amount} ⭐`
    );
  }

  await ctx.reply(`✅ Баланс пополнен на ${amount} ⭐`);
});
