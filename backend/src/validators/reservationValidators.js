import { body, param } from "express-validator";

export const createReservationValidators = [
  body("accommodationId").isMongoId().withMessage("accommodationId must be a valid ObjectId."),
  body("checkIn").matches(/^\d{4}-\d{2}-\d{2}$/).withMessage("checkIn must use YYYY-MM-DD."),
  body("checkOut").matches(/^\d{4}-\d{2}-\d{2}$/).withMessage("checkOut must use YYYY-MM-DD."),
  body("guests").isInt({ min: 1, max: 30 }).withMessage("guests must be between 1 and 30.").toInt(),
  body("guestName").optional({ values: "falsy" }).isString().trim().isLength({ min: 2, max: 80 }),
  body("guestEmail").optional({ values: "falsy" }).isEmail().normalizeEmail(),
];

export const reservationIdValidators = [param("id").isMongoId()];

export const cancelValidators = [
  param("id").isMongoId(),
  body("email").optional({ values: "falsy" }).isEmail().normalizeEmail(),
];

export const statusValidators = [
  param("id").isMongoId(),
  body("status").isIn(["CONFIRMED", "CANCELLED"]),
];

export const userEmailValidators = [
  param("email").isEmail().withMessage("The email is invalid.").normalizeEmail(),
];
