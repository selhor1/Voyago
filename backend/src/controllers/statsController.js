import { asyncHandler } from "../utils/asyncHandler.js";
import * as statsService from "../services/statsService.js";

export const overview = asyncHandler(async (_req, res) => {
  res.json({ success: true, data: await statsService.overview() });
});

export const destinations = asyncHandler(async (_req, res) => {
  res.json({ success: true, data: await statsService.ratingsByDestination() });
});

export const reservations = asyncHandler(async (_req, res) => {
  res.json({ success: true, data: await statsService.reservationStatistics() });
});
