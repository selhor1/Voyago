import { body, param, query } from "express-validator";
import { ACCOMMODATION_TYPES, AMENITIES } from "../constants.js";

const optionalNumber = (name) =>
  query(name)
    .optional({ values: "falsy" })
    .isFloat({ min: 0, max: 20000 })
    .withMessage(`${name} must be a positive number.`)
    .toFloat();

export const searchValidators = [
  query("city").optional({ values: "falsy" }).isString().trim().isLength({ max: 80 }),
  optionalNumber("minPrice"),
  optionalNumber("maxPrice"),
  query("type")
    .optional({ values: "falsy" })
    .isIn(ACCOMMODATION_TYPES)
    .withMessage(`type must be one of: ${ACCOMMODATION_TYPES.join(", ")}.`),
  query("minRating")
    .optional({ values: "falsy" })
    .isFloat({ min: 0, max: 5 })
    .withMessage("minRating must be between 0 and 5.")
    .toFloat(),
  query("guests")
    .optional({ values: "falsy" })
    .isInt({ min: 1, max: 30 })
    .withMessage("guests must be between 1 and 30.")
    .toInt(),
  query("amenities").optional({ values: "falsy" }).isString().isLength({ max: 400 }),
  query("checkIn").optional({ values: "falsy" }).matches(/^\d{4}-\d{2}-\d{2}$/),
  query("checkOut").optional({ values: "falsy" }).matches(/^\d{4}-\d{2}-\d{2}$/),
  query("sort")
    .optional({ values: "falsy" })
    .isIn(["price_asc", "price_desc", "rating_desc"])
    .withMessage("sort must be price_asc, price_desc or rating_desc."),
  query("page").optional({ values: "falsy" }).isInt({ min: 1, max: 1000 }).toInt(),
  query("limit").optional({ values: "falsy" }).isInt({ min: 1, max: 120 }).toInt(),
  query("includeInactive").optional().isBoolean().toBoolean(),
];

const accommodationBody = [
  body("name").isString().trim().isLength({ min: 3, max: 120 }),
  body("description").isString().trim().isLength({ min: 20, max: 2000 }),
  body("location.city").isString().trim().isLength({ min: 2, max: 80 }),
  body("location.country").isString().trim().isLength({ min: 2, max: 80 }),
  body("location.address").isString().trim().isLength({ min: 3, max: 160 }),
  body("location.coordinates.latitude").isFloat({ min: -90, max: 90 }).toFloat(),
  body("location.coordinates.longitude").isFloat({ min: -180, max: 180 }).toFloat(),
  body("type").isIn(ACCOMMODATION_TYPES),
  body("pricePerNight").isFloat({ gt: 0, max: 20000 }).withMessage("pricePerNight must be greater than 0.").toFloat(),
  body("capacity").isInt({ min: 1, max: 30 }).toInt(),
  body("bedrooms").isInt({ min: 0, max: 20 }).toInt(),
  body("bathrooms").isInt({ min: 1, max: 20 }).toInt(),
  body("amenities").isArray({ min: 1, max: 20 }),
  body("amenities.*").isString().trim().isLength({ min: 2, max: 40 }).isIn(AMENITIES),
  body("images").isArray({ min: 1, max: 8 }),
  body("images.*").isString().trim().isURL({ require_protocol: true }),
  body("host.name").isString().trim().isLength({ min: 2, max: 80 }),
  body("host.verified").optional().isBoolean().toBoolean(),
  body("rules.smokingAllowed").optional().isBoolean().toBoolean(),
  body("rules.petsAllowed").optional().isBoolean().toBoolean(),
  body("rules.checkIn").optional().matches(/^\d{2}:\d{2}$/),
  body("rules.checkOut").optional().matches(/^\d{2}:\d{2}$/),
  body("isActive").optional().isBoolean().toBoolean(),
];

export const createAccommodationValidators = accommodationBody;

export const updateAccommodationValidators = [
  param("id").isMongoId(),
  ...accommodationBody,
];

export const idParam = [param("id").isMongoId().withMessage("The identifier is not a valid ObjectId.")];

export const amenityUpdateValidators = [
  param("id").isMongoId(),
  body("amenity").isString().trim().isIn(AMENITIES).withMessage("Unknown amenity."),
];

export const availabilityValidators = [
  param("id").isMongoId(),
  query("checkIn").matches(/^\d{4}-\d{2}-\d{2}$/),
  query("checkOut").matches(/^\d{4}-\d{2}-\d{2}$/),
  query("guests").optional({ values: "falsy" }).isInt({ min: 1, max: 30 }).toInt(),
];
