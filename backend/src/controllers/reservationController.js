import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as reservationService from "../services/reservationService.js";

function guestFromRequest(req) {
  if (req.user) {
    return { name: req.user.name, email: req.user.email };
  }
  const name = req.body.guestName;
  const email = req.body.guestEmail;
  if (!name || !email) {
    throw new ApiError(400, "Provide guestName and guestEmail, or sign in before reserving.");
  }
  return { name, email };
}

export const create = asyncHandler(async (req, res) => {
  const data = await reservationService.createReservation({
    accommodationId: req.body.accommodationId,
    checkIn: req.body.checkIn,
    checkOut: req.body.checkOut,
    guests: req.body.guests,
    user: guestFromRequest(req),
  });
  res.status(201).json({ success: true, data });
});

export const list = asyncHandler(async (_req, res) => {
  const data = await reservationService.listReservations();
  res.json({ success: true, data });
});

export const getOne = asyncHandler(async (req, res) => {
  const data = await reservationService.getReservation(req.params.id);
  res.json({ success: true, data });
});

export const listByUser = asyncHandler(async (req, res) => {
  const email = req.params.email.toLowerCase();
  if (req.user && req.user.role !== "admin" && req.user.email !== email) {
    throw new ApiError(403, "You can only view reservations for your own account.");
  }
  const data = await reservationService.listByEmail(email);
  res.json({ success: true, data });
});

export const cancel = asyncHandler(async (req, res) => {
  const actor = req.user
    ? { role: req.user.role, email: req.user.email }
    : { role: "customer", email: req.body.email };
  const data = await reservationService.cancelReservation(req.params.id, { actor });
  res.json({ success: true, data });
});

export const updateStatus = asyncHandler(async (req, res) => {
  const data = await reservationService.updateReservationStatus(req.params.id, req.body.status);
  res.json({ success: true, data });
});
