import { getEnv } from "./config/env.js";
import { connectDb } from "./config/db.js";
import { app } from "./app.js";

const env = getEnv();

if (env.jwtSecret === "dev-only-voyago-secret-change-me") {
  console.warn("JWT_SECRET is using the development default. Set a private value in backend/.env.");
}

try {
  await connectDb(env.mongodbUri);
  console.log("Connected to MongoDB.");
  app.listen(env.port, () => {
    console.log(`Voyago API listening on http://localhost:${env.port}`);
  });
} catch (error) {
  console.error("Failed to start the API. Is MongoDB running as replica set rs0?");
  console.error(error.message);
  process.exit(1);
}
