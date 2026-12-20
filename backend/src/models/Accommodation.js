import mongoose from "mongoose";
import { ACCOMMODATION_TYPES, AMENITIES } from "../constants.js";
import { accommodationIndexes, applyIndexes } from "../config/indexes.js";

const accommodationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    slug: { type: String, required: true, trim: true, lowercase: true },
    description: { type: String, required: true, trim: true, minlength: 20, maxlength: 2000 },
    location: {
      city: { type: String, required: true, trim: true },
      country: { type: String, required: true, trim: true, default: "Morocco" },
      address: { type: String, required: true, trim: true },
      coordinates: {
        latitude: { type: Number, required: true, min: -90, max: 90 },
        longitude: { type: Number, required: true, min: -180, max: 180 },
      },
    },
    type: { type: String, required: true, enum: ACCOMMODATION_TYPES },
    pricePerNight: { type: Number, required: true, min: 1, max: 20000 },
    capacity: { type: Number, required: true, min: 1, max: 30 },
    bedrooms: { type: Number, required: true, min: 0, max: 20 },
    bathrooms: { type: Number, required: true, min: 1, max: 20 },
    amenities: {
      type: [String],
      required: true,
      validate: {
        validator(values) {
          return values.length > 0 && values.length <= 20 && values.every((value) => AMENITIES.includes(value) || (value.length >= 2 && value.length <= 40));
        },
        message: "Provide between 1 and 20 amenities.",
      },
    },
    images: {
      type: [String],
      required: true,
      validate: {
        validator(values) {
          return values.length >= 1 && values.length <= 8;
        },
        message: "Provide between 1 and 8 image URLs.",
      },
    },
    rating: {
      average: { type: Number, required: true, min: 0, max: 5, default: 0 },
      count: { type: Number, required: true, min: 0, default: 0 },
    },
    host: {
      name: { type: String, required: true, trim: true },
      verified: { type: Boolean, required: true, default: false },
    },
    rules: {
      smokingAllowed: { type: Boolean, required: true, default: false },
      petsAllowed: { type: Boolean, required: true, default: false },
      checkIn: { type: String, required: true, default: "15:00" },
      checkOut: { type: String, required: true, default: "11:00" },
    },
    isActive: { type: Boolean, required: true, default: true },
    // Incremented inside the booking transaction so concurrent bookings of the
    // same accommodation conflict on this document and one of them retries.
    bookingVersion: { type: Number, required: true, default: 0 },
  },
  { timestamps: true }
);

applyIndexes(accommodationSchema, accommodationIndexes);

accommodationSchema.set("toJSON", {
  versionKey: false,
  transform(_doc, ret) {
    delete ret.bookingVersion;
    return ret;
  },
});

export const Accommodation = mongoose.model("Accommodation", accommodationSchema);
