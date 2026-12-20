// Run with:
// mongosh "mongodb://127.0.0.1:27017/voyago_db?replicaSet=rs0" scripts/queries.mongosh.js
//
// The same operations are executed by Node in scripts/demoQueries.js.

const dbName = db.getName();
print(`Database: ${dbName}`);

print("\n1. Multicriteria search");
printjson(
  db.accommodations
    .find(
      {
        isActive: true,
        "location.city": "Marrakech",
        pricePerNight: { $gte: 400, $lte: 1200 },
        capacity: { $gte: 2 },
        amenities: { $all: ["WiFi"] },
        "rating.average": { $gte: 4 },
      },
      { name: 1, type: 1, pricePerNight: 1, "rating.average": 1 }
    )
    .limit(5)
    .toArray()
);

print("\n2. Embedded location and amenity array");
printjson(
  db.accommodations
    .find(
      {
        "location.country": "Morocco",
        "location.city": { $in: ["Chefchaouen", "Essaouira"] },
        amenities: "Sea View",
      },
      { name: 1, location: 1, amenities: 1 }
    )
    .limit(5)
    .toArray()
);

print("\n3. Availability: Marrakech hostels with no confirmed overlap on 20-24 June 2027");
const checkIn = ISODate("2027-06-20T00:00:00Z");
const checkOut = ISODate("2027-06-24T00:00:00Z");
printjson(
  db.accommodations
    .aggregate([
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
          ],
          as: "conflicts",
        },
      },
      { $project: { name: 1, available: { $eq: [{ $size: "$conflicts" }, 0] }, conflicts: { reference: 1 } } },
    ])
    .toArray()
);

print("\n4. Average rating by destination");
printjson(
  db.accommodations
    .aggregate([
      { $match: { isActive: true } },
      { $group: { _id: "$location.city", averageRating: { $avg: "$rating.average" }, accommodations: { $sum: 1 } } },
      { $sort: { averageRating: -1 } },
    ])
    .toArray()
);

print("\n5. Reservation statistics");
printjson(
  db.reservations
    .aggregate([
      {
        $group: {
          _id: null,
          reservations: { $sum: 1 },
          revenue: { $sum: { $cond: [{ $eq: ["$status", "CONFIRMED"] }, "$totalPrice", 0] } },
        },
      },
    ])
    .toArray()
);
printjson(
  db.reservations
    .aggregate([
      { $match: { status: "CONFIRMED" } },
      { $group: { _id: "$accommodation.name", reservations: { $sum: 1 }, revenue: { $sum: "$totalPrice" } } },
      { $sort: { reservations: -1 } },
      { $limit: 5 },
    ])
    .toArray()
);

print("\n6. $lookup reviews");
printjson(
  db.accommodations
    .aggregate([
      { $lookup: { from: "reviews", localField: "_id", foreignField: "accommodation", as: "reviews" } },
      { $match: { "reviews.0": { $exists: true } } },
      { $project: { name: 1, reviewCount: { $size: "$reviews" }, reviewAverage: { $avg: "$reviews.rating" } } },
      { $limit: 3 },
    ])
    .toArray()
);

print("\n7. explain");
printjson(
  db.accommodations
    .find({
      isActive: true,
      "location.city": "Marrakech",
      type: "Riad",
      capacity: { $gte: 2 },
      pricePerNight: { $lte: 1500 },
    })
    .explain("executionStats")
);

print("\n8. $addToSet");
printjson(
  db.accommodations.findOneAndUpdate(
    { "location.city": "Ifrane", type: "Villa" },
    { $addToSet: { amenities: "Fireplace" } },
    { returnDocument: "after", projection: { name: 1, amenities: 1 } }
  )
);

print("\nIndexes");
printjson(db.accommodations.getIndexes());
printjson(db.reservations.getIndexes());
printjson(db.users.getIndexes());
