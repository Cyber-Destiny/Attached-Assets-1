import { Router } from "express";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { affiliatesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { signToken, authMiddleware } from "../middlewares/auth.js";
import { LoginBody, RegisterBody, ForgotPasswordBody } from "@workspace/api-zod";

const router = Router();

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

router.post("/login", async (req, res) => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const { email, password } = parsed.data;
  const [affiliate] = await db.select().from(affiliatesTable).where(eq(affiliatesTable.email, email)).limit(1);
  if (!affiliate) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  const valid = await bcrypt.compare(password, affiliate.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  if (affiliate.status === "pending") {
    res.status(403).json({ error: "Your application is pending admin approval." });
    return;
  }
  if (affiliate.status === "suspended") {
    res.status(401).json({ error: "Account suspended" });
    return;
  }
  const token = signToken({ affiliateId: affiliate.id, role: affiliate.role });
  res.json({ token, affiliate: formatAffiliate(affiliate) });
});

router.post("/register", async (req, res) => {
  const parsed = RegisterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const { fullName, email, username, password, referralCode } = parsed.data;

  const [existingEmail] = await db.select().from(affiliatesTable).where(eq(affiliatesTable.email, email)).limit(1);
  if (existingEmail) {
    res.status(400).json({ error: "Email already registered" });
    return;
  }
  const [existingUsername] = await db.select().from(affiliatesTable).where(eq(affiliatesTable.username, username)).limit(1);
  if (existingUsername) {
    res.status(400).json({ error: "Username already taken" });
    return;
  }
  const [existingCode] = await db.select().from(affiliatesTable).where(eq(affiliatesTable.referralCode, referralCode.toUpperCase())).limit(1);
  if (existingCode) {
    res.status(400).json({ error: "Referral code already taken" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await db.insert(affiliatesTable).values({
    fullName,
    email,
    username,
    referralCode: referralCode.toUpperCase(),
    passwordHash,
    commissionPercent: "20",
    status: "pending",
    role: "affiliate",
    emailVerified: false,
  });

  res.status(201).json({ message: "Application submitted. Awaiting admin approval." });
});

router.post("/forgot-password", async (req, res) => {
  const parsed = ForgotPasswordBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  res.json({ message: "If that email exists, a reset link has been sent." });
});

router.get("/me", authMiddleware, async (req, res) => {
  const { affiliateId } = (req as any).auth;
  const [affiliate] = await db.select().from(affiliatesTable).where(eq(affiliatesTable.id, affiliateId)).limit(1);
  if (!affiliate) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(formatAffiliate(affiliate));
});

export default router;
