import { body, param } from "express-validator";

export const createReviewValidators = [
  body("accommodationId").isMongoId(),
  body("rating").isInt({ min: 1, max: 5 }).withMessage("Rating must be an integer between 1 and 5.").toInt(),
  body("comment").isString().trim().isLength({ min: 5, max: 1000 }),
  body("guestName").optional({ values: "falsy" }).isString().trim().isLength({ min: 2, max: 80 }),
  body("guestEmail").optional({ values: "falsy" }).isEmail().normalizeEmail(),
];

export const reviewListValidators = [param("accommodationId").isMongoId()];
