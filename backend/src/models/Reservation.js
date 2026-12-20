import mongoose from "mongoose";
import { RESERVATION_STATUSES } from "../constants.js";
import { applyIndexes, reservationIndexes } from "../config/indexes.js";

const reservationSchema = new mongoose.Schema(
  {
    reference: { type: String, required: true, trim: true },
    user: {
      name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
      email: { type: String, required: true, trim: true, lowercase: true, maxlength: 120 },
    },
    accommodation: {
      id: { type: mongoose.Schema.Types.ObjectId, ref: "Accommodation", required: true },
      name: { type: String, required: true },
      city: { type: String, required: true },
      country: { type: String, required: true },
      image: { type: String, required: true },
    },
    checkIn: { type: Date, required: true },
    checkOut: { type: Date, required: true },
    guests: { type: Number, required: true, min: 1, max: 30 },
    numberOfNights: { type: Number, required: true, min: 1, max: 30 },
    pricePerNight: { type: Number, required: true, min: 1 },
    totalPrice: { type: Number, required: true, min: 1 },
    status: { type: String, required: true, enum: RESERVATION_STATUSES, default: "CONFIRMED" },
  },
  { timestamps: true }
);

applyIndexes(reservationSchema, reservationIndexes);

reservationSchema.set("toJSON", { versionKey: false });

export const Reservation = mongoose.model("Reservation", reservationSchema);
