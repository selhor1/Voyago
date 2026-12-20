import { Router } from "express";
import { optionalAuth, requireAuth, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import * as controller from "../controllers/accommodationController.js";
import {
  amenityUpdateValidators,
  availabilityValidators,
  createAccommodationValidators,
  idParam,
  searchValidators,
  updateAccommodationValidators,
} from "../validators/accommodationValidators.js";

const router = Router();

router.get("/", searchValidators, validate, optionalAuth, controller.search);
router.get("/search", searchValidators, validate, optionalAuth, controller.search);
router.get("/featured", controller.featured);
router.get("/destinations", controller.destinations);
router.get("/meta", controller.meta);
router.get("/:id/availability", availabilityValidators, validate, controller.availability);
router.get("/:id", idParam, validate, optionalAuth, controller.getOne);
router.post("/", requireAuth, requireRole("admin"), createAccommodationValidators, validate, controller.create);
router.put("/:id", requireAuth, requireRole("admin"), updateAccommodationValidators, validate, controller.update);
router.patch("/:id/amenities", requireAuth, requireRole("admin"), amenityUpdateValidators, validate, controller.addAmenity);
router.delete("/:id", requireAuth, requireRole("admin"), idParam, validate, controller.remove);

export default router;
