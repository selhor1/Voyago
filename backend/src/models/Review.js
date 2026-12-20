import mongoose from "mongoose";
import { applyIndexes, reviewIndexes } from "../config/indexes.js";

const reviewSchema = new mongoose.Schema(
  {
    accommodation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Accommodation",
      required: true,
    },
    user: {
      name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
      email: { type: String, required: true, trim: true, lowercase: true, maxlength: 120 },
    },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true, minlength: 5, maxlength: 1000 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

applyIndexes(reviewSchema, reviewIndexes);
reviewSchema.set("toJSON", { versionKey: false });

export const Review = mongoose.model("Review", reviewSchema);
