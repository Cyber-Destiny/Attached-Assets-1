import { Router } from "express";
import { z } from "zod";
import { db } from "@workspace/db";
import { affiliatesTable, dailyStatsTable, referredUsersTable, notificationsTable, wagerTransactionsTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";

const router = Router();

function getToday() {
  return new Date().toISOString().slice(0, 10);
}

async function upsertDailyStat(affiliateId: number, field: "clicks" | "signups" | "deposits") {
  const col = {
    clicks: dailyStatsTable.clicks,
    signups: dailyStatsTable.signups,
    deposits: dailyStatsTable.deposits,
  }[field];

  await db
    .insert(dailyStatsTable)
    .values({
      affiliateId,
      date: getToday(),
      clicks: field === "clicks" ? 1 : 0,
      signups: field === "signups" ? 1 : 0,
      deposits: field === "deposits" ? 1 : 0,
      wagerVolume: "0",
      revenue: "0",
      commissions: "0",
    })
    .onConflictDoUpdate({
      target: [dailyStatsTable.affiliateId, dailyStatsTable.date],
      set: { [field]: sql`${col} + 1` },
    });
}

router.get("/track", async (req, res) => {
  const ref = req.query.ref ? String(req.query.ref).toUpperCase() : null;
  const redirect = req.query.redirect ? String(req.query.redirect) : null;

  if (!ref) {
    res.status(400).json({ error: "Missing ref parameter" });
    return;
  }

  const [affiliate] = await db
    .select({ id: affiliatesTable.id })
    .from(affiliatesTable)
    .where(eq(affiliatesTable.referralCode, ref))
    .limit(1);

  if (!affiliate) {
    res.status(404).json({ error: "Invalid referral code" });
    return;
  }

  await upsertDailyStat(affiliate.id, "clicks");

  if (redirect) {
    res.redirect(302, redirect);
  } else {
    res.json({ tracked: true, ref });
  }
});

const SignupAttributionBody = z.object({
  username: z.string().min(1),
  referralCode: z.string().min(1),
  excludeAffiliateId: z.number().optional(),
});

router.post("/track/signup", async (req, res) => {
  const parsed = SignupAttributionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Missing username or referralCode" });
    return;
  }

  const { username, referralCode, excludeAffiliateId } = parsed.data;
  const code = referralCode.toUpperCase();

  const [affiliate] = await db
    .select({ id: affiliatesTable.id, status: affiliatesTable.status })
    .from(affiliatesTable)
    .where(eq(affiliatesTable.referralCode, code))
    .limit(1);

  if (!affiliate) {
    res.status(404).json({ error: "Invalid referral code" });
    return;
  }

  if (affiliate.status === "suspended") {
    res.status(403).json({ error: "Affiliate is suspended" });
    return;
  }

  if (excludeAffiliateId && affiliate.id === excludeAffiliateId) {
    res.status(400).json({ error: "Self-referral is not allowed" });
    return;
  }

  const [existing] = await db
    .select({ id: referredUsersTable.id })
    .from(referredUsersTable)
    .where(
      and(
        eq(referredUsersTable.affiliateId, affiliate.id),
        eq(referredUsersTable.username, username)
      )
    )
    .limit(1);

  if (existing) {
    res.status(409).json({ error: "User already attributed to this affiliate" });
    return;
  }

  await db.insert(referredUsersTable).values({
    affiliateId: affiliate.id,
    username,
    hasDeposited: false,
    totalWagered: "0",
    revenueGenerated: "0",
    commissionGenerated: "0",
  });

  await upsertDailyStat(affiliate.id, "signups");

  await db.insert(notificationsTable).values({
    affiliateId: affiliate.id,
    type: "new_signup",
    message: `New signup via your referral link: ${username}`,
    read: false,
  });

  res.status(201).json({
    attributed: true,
    affiliateId: affiliate.id,
    username,
  });
});

const DepositAttributionBody = z.object({
  username: z.string().min(1),
  referralCode: z.string().min(1),
  wagerAmount: z.number().min(0),
  platformFeePercent: z.number().min(0).max(100).default(10),
  commissionPercent: z.number().min(0).max(100).optional(),
});

router.post("/track/deposit", async (req, res) => {
  const parsed = DepositAttributionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }

  const { username, referralCode, wagerAmount, platformFeePercent } = parsed.data;
  const code = referralCode.toUpperCase();

  const [affiliate] = await db
    .select({ id: affiliatesTable.id, commissionPercent: affiliatesTable.commissionPercent })
    .from(affiliatesTable)
    .where(eq(affiliatesTable.referralCode, code))
    .limit(1);

  if (!affiliate) {
    res.status(404).json({ error: "Invalid referral code" });
    return;
  }

  const [referredUser] = await db
    .select()
    .from(referredUsersTable)
    .where(
      and(
        eq(referredUsersTable.affiliateId, affiliate.id),
        eq(referredUsersTable.username, username)
      )
    )
    .limit(1);

  if (!referredUser) {
    res.status(404).json({ error: "User not attributed to this affiliate" });
    return;
  }

  const platformRevenue = wagerAmount * (platformFeePercent / 100);
  const commissionRate = parsed.data.commissionPercent ?? parseFloat(affiliate.commissionPercent);
  const commissionEarned = platformRevenue * (commissionRate / 100);
  const wasFirstDeposit = !referredUser.hasDeposited;

  await db.insert(wagerTransactionsTable).values({
    affiliateId: affiliate.id,
    username,
    wagerAmount: wagerAmount.toFixed(2),
    platformFeePercent: platformFeePercent.toFixed(2),
    platformRevenue: platformRevenue.toFixed(2),
    commissionPercent: commissionRate.toFixed(2),
    commissionEarned: commissionEarned.toFixed(2),
    gameRef: (req.body.gameRef as string) || null,
  });

  await db
    .update(referredUsersTable)
    .set({
      hasDeposited: true,
      totalWagered: sql`${referredUsersTable.totalWagered} + ${wagerAmount.toFixed(2)}`,
      revenueGenerated: sql`${referredUsersTable.revenueGenerated} + ${platformRevenue.toFixed(2)}`,
      commissionGenerated: sql`${referredUsersTable.commissionGenerated} + ${commissionEarned.toFixed(2)}`,
    })
    .where(
      and(
        eq(referredUsersTable.affiliateId, affiliate.id),
        eq(referredUsersTable.username, username)
      )
    );

  const today = getToday();
  await db
    .insert(dailyStatsTable)
    .values({
      affiliateId: affiliate.id,
      date: today,
      clicks: 0,
      signups: 0,
      deposits: wasFirstDeposit ? 1 : 0,
      wagerVolume: wagerAmount.toFixed(2),
      revenue: platformRevenue.toFixed(2),
      commissions: commissionEarned.toFixed(2),
    })
    .onConflictDoUpdate({
      target: [dailyStatsTable.affiliateId, dailyStatsTable.date],
      set: {
        deposits: wasFirstDeposit
          ? sql`${dailyStatsTable.deposits} + 1`
          : dailyStatsTable.deposits,
        wagerVolume: sql`${dailyStatsTable.wagerVolume} + ${wagerAmount.toFixed(2)}`,
        revenue: sql`${dailyStatsTable.revenue} + ${platformRevenue.toFixed(2)}`,
        commissions: sql`${dailyStatsTable.commissions} + ${commissionEarned.toFixed(2)}`,
      },
    });

  if (wasFirstDeposit) {
    await db.insert(notificationsTable).values({
      affiliateId: affiliate.id,
      type: "new_depositor",
      message: `${username} made their first deposit! You earned ₦${commissionEarned.toFixed(2)} in commission.`,
      read: false,
    });
  }

  res.status(200).json({
    attributed: true,
    affiliateId: affiliate.id,
    username,
    wagerAmount,
    platformRevenue,
    commissionEarned,
    wasFirstDeposit,
  });
});

export default router;
