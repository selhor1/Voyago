import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as reviewService from "../services/reviewService.js";

export const list = asyncHandler(async (req, res) => {
  const data = await reviewService.listReviews(req.params.accommodationId);
  res.json({ success: true, data });
});

export const create = asyncHandler(async (req, res) => {
  const user = req.user
    ? { name: req.user.name, email: req.user.email }
    : { name: req.body.guestName, email: req.body.guestEmail };
  if (!user?.name || !user?.email) {
    throw new ApiError(400, "Provide guestName and guestEmail, or sign in before reviewing.");
  }
  const data = await reviewService.createReview({
    accommodationId: req.body.accommodationId,
    rating: req.body.rating,
    comment: req.body.comment,
    user,
  });
  res.status(201).json({ success: true, data });
});
