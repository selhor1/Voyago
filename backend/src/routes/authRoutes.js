import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import * as controller from "../controllers/authController.js";
import { loginValidators, registerValidators } from "../validators/authValidators.js";

const router = Router();

router.post("/register", registerValidators, validate, controller.register);
router.post("/login", loginValidators, validate, controller.login);
router.get("/me", requireAuth, controller.me);

export default router;
