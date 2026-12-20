import { Router } from "express";
import { optionalAuth, requireAuth, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import * as controller from "../controllers/reservationController.js";
import {
  cancelValidators,
  createReservationValidators,
  reservationIdValidators,
  statusValidators,
  userEmailValidators,
} from "../validators/reservationValidators.js";

const router = Router();

router.post("/", optionalAuth, createReservationValidators, validate, controller.create);
router.get("/", requireAuth, requireRole("admin"), controller.list);
router.get("/user/:email", optionalAuth, userEmailValidators, validate, controller.listByUser);
router.get("/:id", reservationIdValidators, validate, controller.getOne);
router.patch("/:id/cancel", optionalAuth, cancelValidators, validate, controller.cancel);
router.patch("/:id/status", requireAuth, requireRole("admin"), statusValidators, validate, controller.updateStatus);

export default router;
