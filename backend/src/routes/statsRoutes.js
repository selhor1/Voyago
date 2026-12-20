import { Router } from "express";
import * as controller from "../controllers/statsController.js";

const router = Router();

router.get("/overview", controller.overview);
router.get("/destinations", controller.destinations);
router.get("/reservations", controller.reservations);

export default router;
