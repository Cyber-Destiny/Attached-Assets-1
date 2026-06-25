import { Router } from "express";
import { db } from "@workspace/db";
import { affiliatesTable, dailyStatsTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";

const router = Router();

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

  const today = new Date().toISOString().slice(0, 10);

  await db
    .insert(dailyStatsTable)
    .values({
      affiliateId: affiliate.id,
      date: today,
      clicks: 1,
      signups: 0,
      deposits: 0,
      wagerVolume: "0",
      revenue: "0",
      commissions: "0",
    })
    .onConflictDoUpdate({
      target: [dailyStatsTable.affiliateId, dailyStatsTable.date],
      set: {
        clicks: sql`${dailyStatsTable.clicks} + 1`,
      },
    });

  if (redirect) {
    res.redirect(302, redirect);
  } else {
    res.json({ tracked: true, ref });
  }
});

export default router;
