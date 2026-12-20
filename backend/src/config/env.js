import dotenv from "dotenv";

dotenv.config();

export function getEnv() {
  return {
    port: Number(process.env.PORT) || 5000,
    mongodbUri:
      process.env.MONGODB_URI ||
      "mongodb://127.0.0.1:27017/voyago_db?replicaSet=rs0",
    jwtSecret: process.env.JWT_SECRET || "dev-only-voyago-secret-change-me",
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
    frontendOrigin: process.env.FRONTEND_ORIGIN || "http://localhost:5173",
    nodeEnv: process.env.NODE_ENV || "development",
  };
}
