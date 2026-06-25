import { Router } from "express";
import { db } from "@workspace/db";
import { affiliatesTable, referredUsersTable, dailyStatsTable, withdrawalsTable, notificationsTable, wagerTransactionsTable } from "@workspace/db";
import { eq, and, desc, ilike, count, sum, sql } from "drizzle-orm";
import { authMiddleware } from "../middlewares/auth.js";
import { RequestWithdrawalBody } from "@workspace/api-zod";

const router = Router();
router.use(authMiddleware);

router.get("/me/stats", async (req, res) => {
  const { affiliateId } = (req as any).auth;

  const referredRows = await db.select().from(referredUsersTable).where(eq(referredUsersTable.affiliateId, affiliateId));

  const totalSignups = referredRows.length;
  const depositors = referredRows.filter(r => r.hasDeposited).length;
  const totalWagered = referredRows.reduce((s, r) => s + parseFloat(r.totalWagered), 0);
  const platformRevenue = referredRows.reduce((s, r) => s + parseFloat(r.revenueGenerated), 0);
  const totalCommission = referredRows.reduce((s, r) => s + parseFloat(r.commissionGenerated), 0);

  const [statsRow] = await db.select({
    totalClicks: sum(dailyStatsTable.clicks),
  }).from(dailyStatsTable).where(eq(dailyStatsTable.affiliateId, affiliateId));

  const totalClicks = parseInt(String(statsRow?.totalClicks ?? 0));

  const approvedWithdrawals = await db.select().from(withdrawalsTable).where(
    and(eq(withdrawalsTable.affiliateId, affiliateId), eq(withdrawalsTable.status, "approved"))
  );
  const totalPaid = approvedWithdrawals.reduce((s, w) => s + parseFloat(w.amount), 0);
  const availableBalance = totalCommission - totalPaid;

  res.json({
    totalClicks,
    totalSignups,
    depositors,
    totalWagered,
    platformRevenue,
    totalCommission,
    totalPaid,
    availableBalance: Math.max(0, availableBalance),
  });
});

router.get("/me/stats/daily", async (req, res) => {
  const { affiliateId } = (req as any).auth;
  const days = parseInt(String(req.query.days ?? "30"));

  const rows = await db.select().from(dailyStatsTable)
    .where(
      and(
        eq(dailyStatsTable.affiliateId, affiliateId),
        sql`${dailyStatsTable.date} >= CURRENT_DATE - ${days}::int`
      )
    )
    .orderBy(dailyStatsTable.date);

  res.json(rows.map(r => ({
    date: r.date,
    clicks: r.clicks,
    signups: r.signups,
    deposits: r.deposits,
    wagerVolume: parseFloat(r.wagerVolume),
    revenue: parseFloat(r.revenue),
    commissions: parseFloat(r.commissions),
  })));
});

router.get("/me/referred-users", async (req, res) => {
  const { affiliateId } = (req as any).auth;
  const page = parseInt(String(req.query.page ?? "1"));
  const limit = parseInt(String(req.query.limit ?? "20"));
  const search = req.query.search ? String(req.query.search) : null;
  const offset = (page - 1) * limit;

  let query = db.select().from(referredUsersTable).where(
    search
      ? and(eq(referredUsersTable.affiliateId, affiliateId), ilike(referredUsersTable.username, `%${search}%`))
      : eq(referredUsersTable.affiliateId, affiliateId)
  );

  const [{ total }] = await db.select({ total: count() }).from(referredUsersTable).where(
    search
      ? and(eq(referredUsersTable.affiliateId, affiliateId), ilike(referredUsersTable.username, `%${search}%`))
      : eq(referredUsersTable.affiliateId, affiliateId)
  );

  const rows = await query.orderBy(desc(referredUsersTable.joinDate)).limit(limit).offset(offset);

  res.json({
    data: rows.map(r => ({
      id: r.id,
      username: r.username,
      joinDate: r.joinDate.toISOString(),
      hasDeposited: r.hasDeposited,
      totalWagered: parseFloat(r.totalWagered),
      revenueGenerated: parseFloat(r.revenueGenerated),
      commissionGenerated: parseFloat(r.commissionGenerated),
    })),
    total,
    page,
    limit,
  });
});

router.get("/me/withdrawals", async (req, res) => {
  const { affiliateId } = (req as any).auth;
  const rows = await db.select().from(withdrawalsTable)
    .where(eq(withdrawalsTable.affiliateId, affiliateId))
    .orderBy(desc(withdrawalsTable.createdAt));

  res.json(rows.map(w => ({
    id: w.id,
    affiliateId: w.affiliateId,
    amount: parseFloat(w.amount),
    bankName: w.bankName,
    accountNumber: w.accountNumber,
    accountName: w.accountName,
    status: w.status,
    transactionId: w.transactionId,
    createdAt: w.createdAt.toISOString(),
    updatedAt: w.updatedAt.toISOString(),
  })));
});

router.post("/me/withdrawals", async (req, res) => {
  const { affiliateId } = (req as any).auth;
  const parsed = RequestWithdrawalBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const { amount, bankName, accountNumber, accountName } = parsed.data;

  if (amount <= 0) {
    res.status(400).json({ error: "Amount must be positive" });
    return;
  }

  const [w] = await db.insert(withdrawalsTable).values({
    affiliateId,
    amount: amount.toString(),
    bankName,
    accountNumber,
    accountName,
    status: "pending",
  }).returning();

  await db.insert(notificationsTable).values({
    affiliateId,
    type: "withdrawal_requested",
    message: `Your withdrawal request of ₦${amount.toLocaleString()} has been submitted.`,
    read: false,
  });

  res.status(201).json({
    id: w.id,
    affiliateId: w.affiliateId,
    amount: parseFloat(w.amount),
    bankName: w.bankName,
    accountNumber: w.accountNumber,
    accountName: w.accountName,
    status: w.status,
    transactionId: w.transactionId,
    createdAt: w.createdAt.toISOString(),
    updatedAt: w.updatedAt.toISOString(),
  });
});

router.get("/me/wager-transactions", async (req, res) => {
  const { affiliateId } = (req as any).auth;
  const page = parseInt(String(req.query.page ?? "1"));
  const limit = parseInt(String(req.query.limit ?? "30"));
  const username = req.query.username ? String(req.query.username) : null;
  const offset = (page - 1) * limit;

  const where = username
    ? and(eq(wagerTransactionsTable.affiliateId, affiliateId), ilike(wagerTransactionsTable.username, `%${username}%`))
    : eq(wagerTransactionsTable.affiliateId, affiliateId);

  const [{ total }] = await db.select({ total: count() }).from(wagerTransactionsTable).where(where);
  const rows = await db.select().from(wagerTransactionsTable)
    .where(where)
    .orderBy(desc(wagerTransactionsTable.createdAt))
    .limit(limit)
    .offset(offset);

  res.json({
    data: rows.map(r => ({
      id: r.id,
      affiliateId: r.affiliateId,
      username: r.username,
      wagerAmount: parseFloat(r.wagerAmount),
      platformFeePercent: parseFloat(r.platformFeePercent),
      platformRevenue: parseFloat(r.platformRevenue),
      commissionPercent: parseFloat(r.commissionPercent),
      commissionEarned: parseFloat(r.commissionEarned),
      gameRef: r.gameRef,
      createdAt: r.createdAt.toISOString(),
    })),
    total,
    page,
    limit,
  });
});

router.get("/me/notifications", async (req, res) => {
  const { affiliateId } = (req as any).auth;
  const rows = await db.select().from(notificationsTable)
    .where(eq(notificationsTable.affiliateId, affiliateId))
    .orderBy(desc(notificationsTable.createdAt))
    .limit(50);

  res.json(rows.map(n => ({
    id: n.id,
    type: n.type,
    message: n.message,
    read: n.read,
    createdAt: n.createdAt.toISOString(),
  })));
});

export default router;
