import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import affiliateRouter from "./affiliate.js";
import adminRouter from "./admin.js";
import trackRouter from "./track.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/affiliates", affiliateRouter);
router.use("/admin", adminRouter);
router.use(trackRouter);

export default router;
