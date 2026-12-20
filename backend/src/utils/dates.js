import { ApiError } from "./ApiError.js";
import { MAX_STAY_NIGHTS } from "../constants.js";

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

export function parseDateOnly(value, label = "Date") {
  if (typeof value !== "string" || !DATE_ONLY.test(value)) {
    throw new ApiError(400, `${label} must use the YYYY-MM-DD format.`);
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new ApiError(400, `${label} is not a valid calendar date.`);
  }
  return date;
}

export function formatDateOnly(date) {
  return new Date(date).toISOString().slice(0, 10);
}

export function startOfTodayUtc() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export function nightsBetween(checkIn, checkOut) {
  return Math.round((checkOut.getTime() - checkIn.getTime()) / 86_400_000);
}

export function assertStayRange(checkIn, checkOut) {
  const nights = nightsBetween(checkIn, checkOut);
  if (nights < 1) {
    throw new ApiError(400, "Check-out must be after check-in. Check-out is exclusive.");
  }
  if (nights > MAX_STAY_NIGHTS) {
    throw new ApiError(400, `A stay cannot exceed ${MAX_STAY_NIGHTS} nights.`);
  }
  if (checkIn < startOfTodayUtc()) {
    throw new ApiError(400, "Check-in cannot be in the past.");
  }
  return nights;
}
