import { getEnv } from "../src/config/env.js";
import { connectDb, disconnectDb } from "../src/config/db.js";
import { Accommodation } from "../src/models/Accommodation.js";
import { Reservation } from "../src/models/Reservation.js";
import { explainCityPriceQuery, ratingsByDestination, reservationStatistics } from "../src/services/statsService.js";

function print(title, value) {
  console.log(`\n=== ${title} ===`);
  console.log(JSON.stringify(value, null, 2));
}

await connectDb(getEnv().mongodbUri);

const multicriteria = await Accommodation.find({
  isActive: true,
  "location.city": "Marrakech",
  pricePerNight: { $gte: 400, $lte: 1200 },
  capacity: { $gte: 2 },
  amenities: { $all: ["WiFi"] },
  "rating.average": { $gte: 4 },
})
  .select("name location.city type pricePerNight capacity amenities rating.average")
  .limit(5)
  .lean();
print("1. Multicriteria search (city, price, capacity, amenities, rating)", multicriteria);

const embedded = await Accommodation.find({
  "location.country": "Morocco",
  "location.city": { $in: ["Chefchaouen", "Essaouira"] },
  amenities: "Sea View",
})
  .select("name location type amenities")
  .limit(5)
  .lean();
print("2. Embedded document and array filter", embedded);

const checkIn = new Date("2027-06-20T00:00:00.000Z");
const checkOut = new Date("2027-06-24T00:00:00.000Z");
const available = await Accommodation.aggregate([
  { $match: { isActive: true, "location.city": "Marrakech", type: "Hostel" } },
  {
    $lookup: {
      from: "reservations",
      let: { accId: "$_id" },
      pipeline: [
        {
          $match: {
            $expr: {
              $and: [
                { $eq: ["$accommodation.id", "$$accId"] },
                { $eq: ["$status", "CONFIRMED"] },
                { $lt: ["$checkIn", checkOut] },
                { $gt: ["$checkOut", checkIn] },
              ],
            },
          },
        },
        { $project: { reference: 1 } },
      ],
      as: "conflicts",
    },
  },
  {
    $project: {
      name: 1,
      available: { $eq: [{ $size: "$conflicts" }, 0] },
      conflicts: 1,
    },
  },
]);
print("3. Availability around 2027-06-20 for Marrakech hostels", available);

print("4. Average rating by destination", await ratingsByDestination());
print("5. Reservation statistics", await reservationStatistics());

const withReviews = await Accommodation.aggregate([
  { $match: { isActive: true } },
  {
    $lookup: {
      from: "reviews",
      localField: "_id",
      foreignField: "accommodation",
      as: "writtenReviews",
    },
  },
  { $match: { "writtenReviews.0": { $exists: true } } },
  {
    $project: {
      name: 1,
      city: "$location.city",
      denormalizedRating: "$rating",
      writtenAverage: { $avg: "$writtenReviews.rating" },
      writtenCount: { $size: "$writtenReviews" },
    },
  },
  { $limit: 3 },
]);
print("6. $lookup accommodations with reviews", withReviews);

const explained = await explainCityPriceQuery();
const winningPlan = explained?.queryPlanner?.winningPlan || explained?.executionStats;
print("7. explain executionStats (winning plan)", {
  stage: explained?.executionStats?.executionStages?.stage,
  indexName: explained?.executionStats?.executionStages?.indexName
    || explained?.queryPlanner?.winningPlan?.inputStage?.indexName
    || explained?.queryPlanner?.winningPlan?.inputStage?.inputStage?.indexName,
  totalDocsExamined: explained?.executionStats?.totalDocsExamined,
  totalKeysExamined: explained?.executionStats?.totalKeysExamined,
  nReturned: explained?.executionStats?.nReturned,
  winningPlan,
});

const amenityUpdate = await Accommodation.findOneAndUpdate(
  { "location.city": "Ifrane", type: "Villa" },
  { $addToSet: { amenities: "Fireplace" } },
  { new: true }
).select("name amenities");
print("8. $addToSet amenity on an Ifrane villa", amenityUpdate);

const sample = await Reservation.findOne({ status: "CONFIRMED", "user.email": "demo@voyago.com" });
print("9. Cancellation restores availability because only CONFIRMED rows block dates", {
  example: sample ? { reference: sample.reference, status: sample.status, checkIn: sample.checkIn, checkOut: sample.checkOut } : null,
  rule: "PATCH /api/reservations/:id/cancel sets status to CANCELLED. The overlap query ignores that status.",
});

const overlap = await Reservation.find({
  "accommodation.id": sample?.accommodation.id,
  status: "CONFIRMED",
  checkIn: { $lt: sample?.checkOut },
  checkOut: { $gt: sample?.checkIn },
}).select("reference status checkIn checkOut");
print("10. Transaction note and current overlap set for one demo stay", {
  why: "Reservation.create and the conflict read run in one transaction. bookingVersion is incremented on the accommodation so concurrent transactions conflict and retry.",
  overlap,
});

await disconnectDb();
