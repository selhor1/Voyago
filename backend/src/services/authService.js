import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";
import { signToken } from "../middleware/auth.js";

const ROUNDS = 10;

export async function register({ name, email, password }) {
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw new ApiError(409, "An account with this email already exists.");
  const user = await User.create({
    name: name.trim(),
    email: email.toLowerCase(),
    password: await bcrypt.hash(password, ROUNDS),
    role: "customer",
  });
  const safe = user.toJSON();
  return { user: safe, token: signToken(user) };
}

export async function login({ email, password }) {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) throw new ApiError(401, "The email or password is incorrect.");
  const matches = await bcrypt.compare(password, user.password);
  if (!matches) throw new ApiError(401, "The email or password is incorrect.");
  return { user: user.toJSON(), token: signToken(user) };
}
