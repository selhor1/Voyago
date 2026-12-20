import mongoose from "mongoose";
import { USER_ROLES } from "../constants.js";
import { applyIndexes, userIndexes } from "../config/indexes.js";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 120 },
    password: { type: String, required: true, minlength: 60, maxlength: 80 },
    role: { type: String, required: true, enum: USER_ROLES, default: "customer" },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

applyIndexes(userSchema, userIndexes);

userSchema.set("toJSON", {
  versionKey: false,
  transform(_doc, ret) {
    delete ret.password;
    return ret;
  },
});

export const User = mongoose.model("User", userSchema);
