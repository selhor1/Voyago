import mongoose from "mongoose";
import { Accommodation } from "../models/Accommodation.js";
import { Review } from "../models/Review.js";
import { ApiError } from "../utils/ApiError.js";

export async function listReviews(accommodationId) {
  if (!mongoose.Types.ObjectId.isValid(accommodationId)) {
    throw new ApiError(400, "The accommodation identifier is invalid.");
  }
  return Review.find({ accommodation: accommodationId }).sort({ createdAt: -1 }).limit(50).lean();
}

export async function createReview(input) {
  const accommodation = await Accommodation.findOne({ _id: input.accommodationId, isActive: true });
  if (!accommodation) throw new ApiError(404, "Accommodation not found.");

  const rating = Number(input.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new ApiError(400, "Rating must be an integer between 1 and 5.");
  }

  const session = await mongoose.startSession();
  try {
    session.startTransaction();
    const [review] = await Review.create(
      [
        {
          accommodation: accommodation._id,
          user: {
            name: input.user.name.trim(),
            email: input.user.email.toLowerCase().trim(),
          },
          rating,
          comment: input.comment.trim(),
        },
      ],
      { session }
    );

    const count = accommodation.rating.count;
    const average = accommodation.rating.average;
    const newCount = count + 1;
    const newAverage = Math.round(((average * count + rating) / newCount) * 10) / 10;
    accommodation.rating = { average: newAverage, count: newCount };
    await accommodation.save({ session });
    await session.commitTransaction();
    return review.toJSON();
  } catch (error) {
    if (session.inTransaction()) await session.abortTransaction();
    throw error;
  } finally {
    await session.endSession();
  }
}
