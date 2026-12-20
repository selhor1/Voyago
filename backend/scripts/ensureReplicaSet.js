import { MongoClient } from "mongodb";
import path from "path";
import { pathToFileURL } from "url";

const HOST = process.env.MONGO_REPL_HOST || "127.0.0.1:27017";
const DIRECT_URI = process.env.MONGO_DIRECT_URI || `mongodb://${HOST}/?directConnection=true`;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function ensureReplicaSet() {
  const client = new MongoClient(DIRECT_URI, { serverSelectionTimeoutMS: 8000 });
  await client.connect();
  try {
    const admin = client.db("admin").admin();
    let initialized = false;
    try {
      await admin.command({ replSetGetStatus: 1 });
      initialized = true;
    } catch (error) {
      const notReady = error?.codeName === "NotYetInitialized" || error?.code === 94;
      if (!notReady) throw error;
    }

    if (!initialized) {
      await admin.command({
        replSetInitiate: {
          _id: "rs0",
          members: [{ _id: 0, host: HOST }],
        },
      });
      console.log(`Initiated replica set rs0 with member ${HOST}.`);
    }

    for (let attempt = 1; attempt <= 30; attempt += 1) {
      try {
        const status = await admin.command({ replSetGetStatus: 1 });
        const primary = status.members?.find((member) => member.stateStr === "PRIMARY");
        if (primary) {
          console.log(`Replica set rs0 primary: ${primary.name}`);
          return status;
        }
      } catch (error) {
        if (attempt === 30) throw error;
      }
      await sleep(1000);
    }
    throw new Error("Replica set rs0 did not elect a primary in time.");
  } finally {
    await client.close();
  }
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isDirectRun) {
  ensureReplicaSet().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
