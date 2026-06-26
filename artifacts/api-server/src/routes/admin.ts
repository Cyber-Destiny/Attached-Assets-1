import { Router } from "express";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { affiliatesTable, referredUsersTable, dailyStatsTable, withdrawalsTable, wagerTransactionsTable } from "@workspace/db";
import { eq, and, desc, ilike, count, sum, sql } from "drizzle-orm";
import { authMiddleware, adminMiddleware } from "../middlewares/auth.js";
import { CreateAffiliateBody, UpdateAffiliateBody } from "@workspace/api-zod";

const router = Router();
router.use(authMiddleware, adminMiddleware);

function formatAffiliate(a: typeof affiliatesTable.$inferSelect) {
  return {
    id: a.id,
    fullName: a.fullName,
    email: a.email,
    username: a.username,
    referralCode: a.referralCode,
    referralLink: `https://ensnake.com?ref=${a.referralCode}`,
    commissionPercent: parseFloat(a.commissionPercent),
    status: a.status,
    role: a.role,
    emailVerified: a.emailVerified,
    createdAt: a.createdAt.toISOString(),
  };
}

router.get("/stats", async (_req, res) => {
  const [affiliateStats] = await db.select({
    total: count(),
  }).from(affiliatesTable);

  const [activeStats] = await db.select({ total: count() }).from(affiliatesTable).where(eq(affiliatesTable.status, "active"));

  const referredRows = await db.select().from(referredUsersTable);
  const totalSignups = referredRows.length;
  const totalDeposits = referredRows.filter(r => r.hasDeposited).length;
  const totalWagered = referredRows.reduce((s, r) => s + parseFloat(r.totalWagered), 0);
  const totalPlatformRevenue = referredRows.reduce((s, r) => s + parseFloat(r.revenueGenerated), 0);
  const totalCommissionsOwed = referredRows.reduce((s, r) => s + parseFloat(r.commissionGenerated), 0);

  const pendingWithdrawals = await db.select().from(withdrawalsTable).where(eq(withdrawalsTable.status, "pending"));
  const pendingTotal = pendingWithdrawals.reduce((s, w) => s + parseFloat(w.amount), 0);

  res.json({
    totalAffiliates: affiliateStats.total,
    activeAffiliates: activeStats.total,
    totalSignups,
    totalDeposits,
    totalWagered,
    totalPlatformRevenue,
    totalCommissionsOwed,
    pendingWithdrawals: pendingTotal,
  });
});

router.get("/stats/daily", async (req, res) => {
  const days = parseInt(String(req.query.days ?? "30"));

  const rows = await db.select({
    date: dailyStatsTable.date,
    clicks: sum(dailyStatsTable.clicks),
    signups: sum(dailyStatsTable.signups),
    deposits: sum(dailyStatsTable.deposits),
    wagerVolume: sum(dailyStatsTable.wagerVolume),
    revenue: sum(dailyStatsTable.revenue),
    commissions: sum(dailyStatsTable.commissions),
  }).from(dailyStatsTable)
    .where(sql`${dailyStatsTable.date} >= CURRENT_DATE - ${days}::int`)
    .groupBy(dailyStatsTable.date)
    .orderBy(dailyStatsTable.date);

  res.json(rows.map(r => ({
    date: r.date,
    clicks: parseInt(String(r.clicks ?? 0)),
    signups: parseInt(String(r.signups ?? 0)),
    deposits: parseInt(String(r.deposits ?? 0)),
    wagerVolume: parseFloat(String(r.wagerVolume ?? 0)),
    revenue: parseFloat(String(r.revenue ?? 0)),
    commissions: parseFloat(String(r.commissions ?? 0)),
  })));
});

router.get("/affiliates", async (req, res) => {
  const page = parseInt(String(req.query.page ?? "1"));
  const limit = parseInt(String(req.query.limit ?? "20"));
  const search = req.query.search ? String(req.query.search) : null;
  const status = req.query.status ? String(req.query.status) : null;
  const offset = (page - 1) * limit;

  const conditions = [];
  if (search) {
    conditions.push(ilike(affiliatesTable.fullName, `%${search}%`));
  }
  if (status && ["active", "suspended", "pending"].includes(status)) {
    conditions.push(eq(affiliatesTable.status, status as any));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [{ total }] = await db.select({ total: count() }).from(affiliatesTable).where(whereClause);
  const affiliates = await db.select().from(affiliatesTable).where(whereClause)
    .orderBy(desc(affiliatesTable.createdAt))
    .limit(limit)
    .offset(offset);

  const data = await Promise.all(affiliates.map(async (a) => {
    const referred = await db.select().from(referredUsersTable).where(eq(referredUsersTable.affiliateId, a.id));
    return {
      ...formatAffiliate(a),
      signups: referred.length,
      depositors: referred.filter(r => r.hasDeposited).length,
      revenueGenerated: referred.reduce((s, r) => s + parseFloat(r.revenueGenerated), 0),
      commissionEarned: referred.reduce((s, r) => s + parseFloat(r.commissionGenerated), 0),
    };
  }));

  res.json({ data, total, page, limit });
});

router.post("/affiliates", async (req, res) => {
  const parsed = CreateAffiliateBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const { fullName, email, username, referralCode, commissionPercent, password } = parsed.data;
  const passwordHash = await bcrypt.hash(password || "changeme123", 10);
  const [a] = await db.insert(affiliatesTable).values({
    fullName,
    email,
    username,
    referralCode: referralCode.toUpperCase(),
    passwordHash,
    commissionPercent: String(commissionPercent),
    status: "active",
    role: "affiliate",
    emailVerified: true,
  }).returning();
  res.status(201).json(formatAffiliate(a));
});

router.get("/affiliates/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [a] = await db.select().from(affiliatesTable).where(eq(affiliatesTable.id, id)).limit(1);
  if (!a) { res.status(404).json({ error: "Not found" }); return; }
  res.json(formatAffiliate(a));
});

router.patch("/affiliates/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const parsed = UpdateAffiliateBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }
  const updates: any = {};
  if (parsed.data.fullName) updates.fullName = parsed.data.fullName;
  if (parsed.data.email) updates.email = parsed.data.email;
  if (parsed.data.commissionPercent !== undefined) updates.commissionPercent = String(parsed.data.commissionPercent);
  if (parsed.data.status) updates.status = parsed.data.status;
  updates.updatedAt = new Date();
  const [a] = await db.update(affiliatesTable).set(updates).where(eq(affiliatesTable.id, id)).returning();
  if (!a) { res.status(404).json({ error: "Not found" }); return; }
  res.json(formatAffiliate(a));
});

router.delete("/affiliates/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(affiliatesTable).where(eq(affiliatesTable.id, id));
  res.status(204).send();
});

router.patch("/affiliates/:id/suspend", async (req, res) => {
  const id = parseInt(req.params.id);
  const [a] = await db.update(affiliatesTable).set({ status: "suspended", updatedAt: new Date() }).where(eq(affiliatesTable.id, id)).returning();
  if (!a) { res.status(404).json({ error: "Not found" }); return; }
  res.json(formatAffiliate(a));
});

router.patch("/affiliates/:id/activate", async (req, res) => {
  const id = parseInt(req.params.id);
  const [a] = await db.update(affiliatesTable).set({ status: "active", updatedAt: new Date() }).where(eq(affiliatesTable.id, id)).returning();
  if (!a) { res.status(404).json({ error: "Not found" }); return; }
  res.json(formatAffiliate(a));
});

router.patch("/affiliates/:id/approve", async (req, res) => {
  const id = parseInt(req.params.id);
  const body = req.body as { commissionPercent?: number };
  const updates: any = { status: "active", updatedAt: new Date() };
  if (body.commissionPercent !== undefined) {
    updates.commissionPercent = String(body.commissionPercent);
  }
  const [a] = await db.update(affiliatesTable).set(updates).where(eq(affiliatesTable.id, id)).returning();
  if (!a) { res.status(404).json({ error: "Not found" }); return; }
  res.json(formatAffiliate(a));
});

router.patch("/affiliates/:id/reject", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(affiliatesTable).where(eq(affiliatesTable.id, id));
  res.json({ message: "Application rejected and removed." });
});

router.get("/applications", async (req, res) => {
  const page = parseInt(String(req.query.page ?? "1"));
  const limit = parseInt(String(req.query.limit ?? "20"));
  const offset = (page - 1) * limit;

  const [{ total }] = await db.select({ total: count() }).from(affiliatesTable)
    .where(eq(affiliatesTable.status, "pending"));

  const affiliates = await db.select().from(affiliatesTable)
    .where(eq(affiliatesTable.status, "pending"))
    .orderBy(desc(affiliatesTable.createdAt))
    .limit(limit)
    .offset(offset);

  res.json({ data: affiliates.map(formatAffiliate), total, page, limit });
});

router.get("/affiliates/:id/stats", async (req, res) => {
  const affiliateId = parseInt(req.params.id);

  const referredRows = await db.select().from(referredUsersTable).where(eq(referredUsersTable.affiliateId, affiliateId));
  const totalSignups = referredRows.length;
  const depositors = referredRows.filter(r => r.hasDeposited).length;
  const totalWagered = referredRows.reduce((s, r) => s + parseFloat(r.totalWagered), 0);
  const platformRevenue = referredRows.reduce((s, r) => s + parseFloat(r.revenueGenerated), 0);
  const totalCommission = referredRows.reduce((s, r) => s + parseFloat(r.commissionGenerated), 0);

  const [statsRow] = await db.select({ totalClicks: sum(dailyStatsTable.clicks) }).from(dailyStatsTable).where(eq(dailyStatsTable.affiliateId, affiliateId));
  const totalClicks = parseInt(String(statsRow?.totalClicks ?? 0));

  const approvedWithdrawals = await db.select().from(withdrawalsTable).where(and(eq(withdrawalsTable.affiliateId, affiliateId), eq(withdrawalsTable.status, "approved")));
  const totalPaid = approvedWithdrawals.reduce((s, w) => s + parseFloat(w.amount), 0);

  res.json({
    totalClicks,
    totalSignups,
    depositors,
    totalWagered,
    platformRevenue,
    totalCommission,
    totalPaid,
    availableBalance: Math.max(0, totalCommission - totalPaid),
  });
});

router.get("/withdrawals", async (req, res) => {
  const page = parseInt(String(req.query.page ?? "1"));
  const limit = parseInt(String(req.query.limit ?? "20"));
  const status = req.query.status ? String(req.query.status) : null;
  const offset = (page - 1) * limit;

  const whereClause = status && ["pending", "approved", "rejected"].includes(status)
    ? eq(withdrawalsTable.status, status as any)
    : undefined;

  const [{ total }] = await db.select({ total: count() }).from(withdrawalsTable).where(whereClause);
  const rows = await db.select().from(withdrawalsTable).where(whereClause)
    .orderBy(desc(withdrawalsTable.createdAt))
    .limit(limit)
    .offset(offset);

  const data = await Promise.all(rows.map(async (w) => {
    const [a] = await db.select({ fullName: affiliatesTable.fullName, username: affiliatesTable.username })
      .from(affiliatesTable).where(eq(affiliatesTable.id, w.affiliateId)).limit(1);
    return {
      id: w.id,
      affiliateId: w.affiliateId,
      affiliateName: a?.fullName,
      affiliateUsername: a?.username,
      amount: parseFloat(w.amount),
      bankName: w.bankName,
      accountNumber: w.accountNumber,
      accountName: w.accountName,
      status: w.status,
      transactionId: w.transactionId,
      createdAt: w.createdAt.toISOString(),
      updatedAt: w.updatedAt.toISOString(),
    };
  }));

  res.json({ data, total, page, limit });
});

router.get("/affiliates/:id/wager-transactions", async (req, res) => {
  const affiliateId = parseInt(req.params.id);
  const page = parseInt(String(req.query.page ?? "1"));
  const limit = parseInt(String(req.query.limit ?? "30"));
  const offset = (page - 1) * limit;

  const [{ total }] = await db.select({ total: count() }).from(wagerTransactionsTable).where(eq(wagerTransactionsTable.affiliateId, affiliateId));
  const rows = await db.select().from(wagerTransactionsTable)
    .where(eq(wagerTransactionsTable.affiliateId, affiliateId))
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

router.patch("/withdrawals/:id/approve", async (req, res) => {
  const id = parseInt(req.params.id);
  const txId = `TXN${Date.now()}`;
  const [w] = await db.update(withdrawalsTable)
    .set({ status: "approved", transactionId: txId, updatedAt: new Date() })
    .where(eq(withdrawalsTable.id, id)).returning();
  if (!w) { res.status(404).json({ error: "Not found" }); return; }

  res.json({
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

router.patch("/withdrawals/:id/reject", async (req, res) => {
  const id = parseInt(req.params.id);
  const [w] = await db.update(withdrawalsTable)
    .set({ status: "rejected", updatedAt: new Date() })
    .where(eq(withdrawalsTable.id, id)).returning();
  if (!w) { res.status(404).json({ error: "Not found" }); return; }
  res.json({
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

export default router;
