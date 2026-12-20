import { Router } from "express";
import { optionalAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import * as controller from "../controllers/reviewController.js";
import { createReviewValidators, reviewListValidators } from "../validators/reviewValidators.js";

const router = Router();

router.get("/:accommodationId", reviewListValidators, validate, controller.list);
router.post("/", optionalAuth, createReviewValidators, validate, controller.create);

export default router;
