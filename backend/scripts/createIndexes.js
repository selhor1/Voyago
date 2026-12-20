import { getEnv } from "../src/config/env.js";
import { connectDb, disconnectDb } from "../src/config/db.js";
import { ensureReplicaSet } from "./ensureReplicaSet.js";
import { Accommodation } from "../src/models/Accommodation.js";
import { Reservation } from "../src/models/Reservation.js";
import { Review } from "../src/models/Review.js";
import { User } from "../src/models/User.js";

const models = [
  ["accommodations", Accommodation],
  ["reservations", Reservation],
  ["reviews", Review],
  ["users", User],
];

await ensureReplicaSet();
await connectDb(getEnv().mongodbUri);

for (const [label, model] of models) {
  await model.syncIndexes();
  const indexes = await model.collection.indexes();
  console.log(`\n${label}`);
  for (const index of indexes) {
    console.log(`  - ${index.name}: ${JSON.stringify(index.key)}${index.unique ? " unique" : ""}`);
  }
}

await disconnectDb();
