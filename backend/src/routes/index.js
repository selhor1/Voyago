import { Router } from "express";
import accommodationRoutes from "./accommodationRoutes.js";
import reservationRoutes from "./reservationRoutes.js";
import reviewRoutes from "./reviewRoutes.js";
import statsRoutes from "./statsRoutes.js";
import authRoutes from "./authRoutes.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({ success: true, data: { service: "voyago-api", status: "ok" } });
});
router.use("/accommodations", accommodationRoutes);
router.use("/reservations", reservationRoutes);
router.use("/reviews", reviewRoutes);
router.use("/statistics", statsRoutes);
router.use("/auth", authRoutes);

export default router;
