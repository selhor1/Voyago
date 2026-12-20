import mongoose from "mongoose";
import { ApiError } from "../utils/ApiError.js";

export function notFound(_req, _res, next) {
  next(new ApiError(404, "The requested resource does not exist."));
}

export function errorHandler(error, _req, res, _next) {
  if (error instanceof ApiError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
      ...(error.details ? { errors: error.details } : {}),
    });
    return;
  }

  if (error instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(error.errors).map((issue) => ({
      field: issue.path,
      message: issue.message,
    }));
    res.status(400).json({ success: false, message: "The document is invalid.", errors });
    return;
  }

  if (error instanceof mongoose.Error.CastError) {
    res.status(400).json({ success: false, message: "A provided identifier or value has the wrong format." });
    return;
  }

  if (error?.code === 11000) {
    res.status(409).json({ success: false, message: "A record with this unique value already exists." });
    return;
  }

  console.error(error);
  res.status(500).json({
    success: false,
    message: "An unexpected error occurred. Please try again.",
  });
}
