import express from "express";
import cors from "cors";
import { PrismaClient } from "@prisma/client";
import { webhookCallback } from "grammy";
import { validateInitData, TelegramUser } from "./auth";
import { CASES, pickWeighted } from "./cases";
import { bot } from "./bot";

const prisma = new PrismaClient();
const app = express();
app.use(cors());
app.use(express.json());

const BOT_TOKEN = process.env.BOT_TOKEN!;
const ADMIN_ID = Number(process.env.ADMIN_ID || 0);

declare global {
  namespace Express {
    interface Request {
      tgUser?: TelegramUser;
    }
  }
}

function authMiddleware(req: express.Request, res: express.Response, next: express.NextFunction) {
  const initData = req.headers["x-telegram-init-data"] as string;
  if (!initData) return res.status(401).json({ error: "Missing initData" });

  try {
    req.tgUser = validateInitData(initData, BOT_TOKEN);
    next();
  } catch (e: any) {
    return res.status(401).json({ error: e.message });
  }
}

async function getOrCreateUser(tg: TelegramUser) {
  const telegramId = BigInt(tg.id);
  let user = await prisma.user.findUnique({ where: { telegramId } });
  if (!user) {
    user = await prisma.user.create({
      data: {
        telegramId,
        username: tg.username,
        firstName: tg.first_name,
        balance: 0,
      },
    });
  }
  return user;
}

app.post("/api/auth", authMiddleware, async (req, res) => {
  const user = await getOrCreateUser(req.tgUser!);
  res.json({
    id: user.id,
    telegramId: Number(user.telegramId),
    balance: user.balance,
    lastFreeCaseAt: user.lastFreeCaseAt,
  });
});

app.get("/api/user", authMiddleware, async (req, res) => {
  const user = await getOrCreateUser(req.tgUser!);
  const now = Date.now();
  const cooldownMs = 24 * 60 * 60 * 1000;
  const lastFree = user.lastFreeCaseAt?.getTime() ?? 0;
  const freeAvailableAt = lastFree + cooldownMs;
  const isAdmin = Number(user.telegramId) === ADMIN_ID;
  const freeReady = isAdmin || now >= freeAvailableAt;

  res.json({
    balance: user.balance,
    freeReady,
    freeAvailableAt: freeReady ? null : freeAvailableAt,
    isAdmin,
  });
});

app.get("/api/cases", (_req, res) => {
  res.json(
    CASES.map((c) => ({
      id: c.id,
      title: c.title,
      price: c.price,
      cooldownHours: c.cooldownHours,
    }))
  );
});

app.post("/api/case/open", authMiddleware, async (req, res) => {
  const { caseId } = req.body;
  const cfg = CASES.find((c) => c.id === caseId);
  if (!cfg) return res.status(400).json({ error: "Unknown case" });

  const user = await getOrCreateUser(req.tgUser!);
  const isAdmin = Number(user.telegramId) === ADMIN_ID;
  const now = new Date();

  if (!isAdmin) {
    if (cfg.id === "free") {
      const cooldownMs = (cfg.cooldownHours ?? 24) * 60 * 60 * 1000;
      if (user.lastFreeCaseAt && now.getTime() - user.lastFreeCaseAt.getTime() < cooldownMs) {
        return res.status(400).json({ error: "Free case cooldown active" });
      }
    }
    if (cfg.price > 0 && user.balance < cfg.price) {
      return res.status(400).json({ error: "Insufficient balance" });
    }
  }

  const prize = pickWeighted(cfg.prizes);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: {
        balance: !isAdmin && cfg.price > 0 ? { decrement: cfg.price } : undefined,
        lastFreeCaseAt: cfg.id === "free" ? now : undefined,
      },
    }),
    prisma.opening.create({
      data: {
        userId: user.id,
        caseId: cfg.id,
        prizeName: prize.name,
        prizeValue: prize.value,
      },
    }),
  ]);

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { balance: { increment: prize.value } },
  });

  res.json({
    prize: { name: prize.name, value: prize.value },
    newBalance: updated.balance,
  });
});

app.post("/api/invoice", authMiddleware, async (req, res) => {
  const { amount } = req.body;
  const allowed = [50, 100, 250, 500];
  if (!allowed.includes(amount)) {
    return res.status(400).json({ error: "Invalid amount" });
  }

  const user = await getOrCreateUser(req.tgUser!);

  await bot.api.sendInvoice(
    Number(user.telegramId),
    `Пополнение DadCase на ${amount} ⭐`,
    `Пакет ${amount} Stars для открытия кейсов`,
    `topup_${user.id}_${amount}_${Date.now()}`,
    "XTR",
    [{ label: `${amount} Stars`, amount }]
  );

  res.json({ ok: true });
});

app.post("/api/promo", authMiddleware, async (req, res) => {
  const { code } = req.body;
  if (!code) return res.status(400).json({ error: "Missing code" });

  const user = await getOrCreateUser(req.tgUser!);

  const promo = await prisma.promoCode.findUnique({ where: { code } });
  if (!promo) return res.status(400).json({ error: "Promo not found" });
  if (promo.usedBy) return res.status(400).json({ error: "Promo already used" });

  await prisma.$transaction([
    prisma.promoCode.update({
      where: { id: promo.id },
      data: { usedBy: user.id, usedAt: new Date() },
    }),
    prisma.user.update({
      where: { id: user.id },
      data: { balance: { increment: promo.amount } },
    }),
  ]);

  const updated = await prisma.user.findUnique({ where: { id: user.id } });
  res.json({ ok: true, amount: promo.amount, newBalance: updated!.balance });
});

app.get("/api/history", authMiddleware, async (req, res) => {
  const user = await getOrCreateUser(req.tgUser!);
  const openings = await prisma.opening.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  res.json(openings);
});

app.post("/api/withdraw", authMiddleware, async (req, res) => {
  const { giftName } = req.body;
  if (!giftName) return res.status(400).json({ error: "Missing giftName" });

  const user = await getOrCreateUser(req.tgUser!);

  if (ADMIN_ID) {
    await bot.api.sendMessage(
      ADMIN_ID,
      `🎁 ЗАЯВКА НА ВЫВОД ПОДАРКА!\n\n` +
        `Пользователь: ${user.username ? "@" + user.username : user.firstName || "Без имени"}\n` +
        `ID: ${user.telegramId}\n` +
        `Подарок: ${giftName}\n` +
        `Баланс: ${user.balance} ⭐`
    );
  }

  res.json({ ok: true, message: "Заявка отправлена администратору" });
});

app.use("/webhook", webhookCallback(bot, "express"));

// Приводим PORT к числу и слушаем на всех интерфейсах (требование Railway)
const PORT: number = Number(process.env.PORT) || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server on :${PORT}`);
});
