import mongoose from "mongoose";
import { Accommodation } from "../models/Accommodation.js";
import { Reservation } from "../models/Reservation.js";
import { ApiError } from "../utils/ApiError.js";
import { assertStayRange, parseDateOnly } from "../utils/dates.js";
import { createReference } from "../utils/reference.js";

const MAX_ATTEMPTS = 4;

function isRetryable(error) {
  const labels = error?.errorLabels;
  const message = String(error?.message || "");
  return (
    labels?.includes?.("TransientTransactionError") ||
    labels?.includes?.("UnknownTransactionCommitResult") ||
    error?.code === 112 ||
    error?.codeName === "WriteConflict" ||
    message.includes("WriteConflict") ||
    message.includes("TransientTransactionError")
  );
}

async function insertWithConflictCheck({ accommodationId, checkIn, checkOut, guests, user }) {
  let lastRetryable;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const session = await mongoose.startSession();
    try {
      session.startTransaction({
        readConcern: { level: "snapshot" },
        writeConcern: { w: "majority" },
      });

      // Touch the accommodation document so two transactions booking the same
      // stay cannot both commit. Inserts of different reservation documents
      // would not conflict by themselves.
      const accommodation = await Accommodation.findOneAndUpdate(
        { _id: accommodationId, isActive: true },
        { $inc: { bookingVersion: 1 } },
        { session, new: true }
      );
      if (!accommodation) {
        throw new ApiError(404, "Accommodation not found.");
      }

      const nights = assertStayRange(checkIn, checkOut);
      if (!Number.isInteger(guests) || guests < 1 || guests > accommodation.capacity) {
        throw new ApiError(
          400,
          `Guest count must be between 1 and ${accommodation.capacity} for this stay.`
        );
      }

      const conflict = await Reservation.findOne({
        "accommodation.id": accommodation._id,
        status: "CONFIRMED",
        checkIn: { $lt: checkOut },
        checkOut: { $gt: checkIn },
      }).session(session);

      if (conflict) {
        throw new ApiError(
          409,
          "These dates are not available. Another confirmed reservation already covers this stay."
        );
      }

      const pricePerNight = accommodation.pricePerNight;
      const [reservation] = await Reservation.create(
        [
          {
            reference: createReference(),
            user,
            accommodation: {
              id: accommodation._id,
              name: accommodation.name,
              city: accommodation.location.city,
              country: accommodation.location.country,
              image: accommodation.images[0],
            },
            checkIn,
            checkOut,
            guests,
            numberOfNights: nights,
            pricePerNight,
            totalPrice: nights * pricePerNight,
            status: "CONFIRMED",
          },
        ],
        { session }
      );

      await session.commitTransaction();
      return reservation.toJSON();
    } catch (error) {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }
      if (error instanceof ApiError) throw error;
      if (isRetryable(error) && attempt < MAX_ATTEMPTS) {
        lastRetryable = error;
        continue;
      }
      if (isRetryable(error)) {
        throw new ApiError(503, "The stay is being booked by someone else. Please try again.");
      }
      throw error;
    } finally {
      await session.endSession();
    }
  }
  console.error(lastRetryable);
  throw new ApiError(503, "The stay is being booked by someone else. Please try again.");
}

export async function createReservation(input) {
  if (!mongoose.Types.ObjectId.isValid(input.accommodationId)) {
    throw new ApiError(400, "The accommodation identifier is invalid.");
  }
  const checkIn = parseDateOnly(input.checkIn, "Check-in");
  const checkOut = parseDateOnly(input.checkOut, "Check-out");
  assertStayRange(checkIn, checkOut);
  return insertWithConflictCheck({
    accommodationId: input.accommodationId,
    checkIn,
    checkOut,
    guests: Number(input.guests),
    user: {
      name: input.user.name.trim(),
      email: input.user.email.toLowerCase().trim(),
    },
  });
}

export async function listReservations() {
  return Reservation.find().sort({ createdAt: -1 }).lean();
}

export async function getReservation(id) {
  const reservation = await Reservation.findById(id).lean();
  if (!reservation) throw new ApiError(404, "Reservation not found.");
  return reservation;
}

export async function listByEmail(email) {
  return Reservation.find({ "user.email": email.toLowerCase() }).sort({ createdAt: -1 }).lean();
}

async function setStatus(id, status) {
  if (status === "CANCELLED") {
    const updated = await Reservation.findOneAndUpdate(
      { _id: id, status: "CONFIRMED" },
      { $set: { status: "CANCELLED" } },
      { new: true }
    );
    if (!updated) {
      const existing = await Reservation.findById(id);
      if (!existing) throw new ApiError(404, "Reservation not found.");
      throw new ApiError(409, "Only a confirmed reservation can be cancelled.");
    }
    return updated.toJSON();
  }

  const session = await mongoose.startSession();
  try {
    session.startTransaction({
      readConcern: { level: "snapshot" },
      writeConcern: { w: "majority" },
    });
    const reservation = await Reservation.findById(id).session(session);
    if (!reservation) throw new ApiError(404, "Reservation not found.");
    if (reservation.status === "CONFIRMED") {
      await session.commitTransaction();
      return reservation.toJSON();
    }
    await Accommodation.findOneAndUpdate(
      { _id: reservation.accommodation.id },
      { $inc: { bookingVersion: 1 } },
      { session }
    );
    const conflict = await Reservation.findOne({
      _id: { $ne: reservation._id },
      "accommodation.id": reservation.accommodation.id,
      status: "CONFIRMED",
      checkIn: { $lt: reservation.checkOut },
      checkOut: { $gt: reservation.checkIn },
    }).session(session);
    if (conflict) {
      throw new ApiError(409, "These dates were booked by another reservation and cannot be confirmed again.");
    }
    reservation.status = "CONFIRMED";
    await reservation.save({ session });
    await session.commitTransaction();
    return reservation.toJSON();
  } catch (error) {
    if (session.inTransaction()) await session.abortTransaction();
    throw error;
  } finally {
    await session.endSession();
  }
}

export async function cancelReservation(id, { actor } = {}) {
  const reservation = await Reservation.findById(id);
  if (!reservation) throw new ApiError(404, "Reservation not found.");
  if (actor?.role !== "admin") {
    const email = actor?.email?.toLowerCase();
    if (!email || email !== reservation.user.email) {
      throw new ApiError(403, "You can only cancel a reservation made with your email.");
    }
  }
  return setStatus(id, "CANCELLED");
}

export async function updateReservationStatus(id, status) {
  return setStatus(id, status);
}
