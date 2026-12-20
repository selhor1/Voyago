import { body } from "express-validator";

const passwordRule = body("password")
  .isString()
  .isLength({ min: 8, max: 72 })
  .withMessage("Password must contain 8 to 72 characters.")
  .matches(/[A-Za-z]/)
  .withMessage("Password must contain a letter.")
  .matches(/[0-9]/)
  .withMessage("Password must contain a number.");

export const registerValidators = [
  body("name").isString().trim().isLength({ min: 2, max: 80 }),
  body("email").isEmail().normalizeEmail(),
  passwordRule,
];

export const loginValidators = [
  body("email").isEmail().normalizeEmail(),
  body("password").isString().isLength({ min: 1, max: 72 }),
];
