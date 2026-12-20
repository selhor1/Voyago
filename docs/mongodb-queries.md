# MongoDB queries used by Voyago

These operations are executed by the API or by `backend/scripts/demoQueries.js`. The same pipelines can be pasted into MongoDB Compass or run with:

```bash
mongosh "mongodb://127.0.0.1:27017/voyago_db?replicaSet=rs0" backend/scripts/queries.mongosh.js
```

## 1. Multicriteria search

```javascript
db.accommodations.find({
  isActive: true,
  "location.city": "Marrakech",
  pricePerNight: { $gte: 400, $lte: 1200 },
  capacity: { $gte: 2 },
  amenities: { $all: ["WiFi"] },
  "rating.average": { $gte: 4 }
})
```

`$gte` and `$lte` bound the price and the rating. `$all` requires every selected amenity. The API builds this filter in `accommodationService.searchAccommodations`.

## 2. Embedded document and array filter

```javascript
db.accommodations.find({
  "location.country": "Morocco",
  "location.city": { $in: ["Chefchaouen", "Essaouira"] },
  amenities: "Sea View"
})
```

`location.city` is a nested field. `amenities` is an array; matching a string matches documents that contain that amenity.

## 3. Availability search

```javascript
db.accommodations.aggregate([
  { $match: { isActive: true, "location.city": "Marrakech" } },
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
                { $gt: ["$checkOut", checkIn] }
              ]
            }
          }
        }
      ],
      as: "conflicts"
    }
  },
  { $match: { conflicts: { $size: 0 } } }
])
```

The API uses this pipeline when the search includes check-in and check-out.

## 4. Average rating by destination

```javascript
db.accommodations.aggregate([
  { $match: { isActive: true } },
  { $group: { _id: "$location.city", averageRating: { $avg: "$rating.average" }, accommodations: { $sum: 1 } } },
  { $sort: { averageRating: -1 } }
])
```

Exposed as `GET /api/statistics/destinations`.

## 5. Reservation statistics

```javascript
db.reservations.aggregate([
  {
    $group: {
      _id: null,
      reservations: { $sum: 1 },
      revenue: { $sum: { $cond: [{ $eq: ["$status", "CONFIRMED"] }, "$totalPrice", 0] } }
    }
  }
])
```

A second pipeline groups confirmed reservations by `accommodation.city`. A third groups them by accommodation and sorts by reservation count. Exposed as `GET /api/statistics/reservations`.

## 6. `$lookup` of reviews

```javascript
db.accommodations.aggregate([
  { $match: { _id: accommodationId } },
  {
    $lookup: {
      from: "reviews",
      let: { accId: "$_id" },
      pipeline: [
        { $match: { $expr: { $eq: ["$accommodation", "$$accId"] } } },
        { $sort: { createdAt: -1 } },
        { $limit: 12 }
      ],
      as: "reviews"
    }
  }
])
```

`GET /api/accommodations/:id` uses this join so the detail page receives the stay and its written reviews together.

## 7. Index usage

```javascript
db.accommodations.find({
  isActive: true,
  "location.city": "Marrakech",
  type: "Riad",
  capacity: { $gte: 2 },
  pricePerNight: { $lte: 1500 }
}).explain("executionStats")
```

`demoQueries.js` prints the winning plan, keys examined and documents examined. An `IXSCAN` means MongoDB used an index instead of reading every accommodation.

## 8. Array update

```javascript
db.accommodations.updateOne(
  { _id: accommodationId },
  { $addToSet: { amenities: "Fireplace" } }
)
```

`PATCH /api/accommodations/:id/amenities` uses `$addToSet`, so the amenity is added only when it is not already present. `demoQueries.js` also runs this update on an Ifrane villa.

## 9. Cancellation

```javascript
db.reservations.updateOne(
  { _id: reservationId, status: "CONFIRMED" },
  { $set: { status: "CANCELLED" } }
)
```

Availability queries match `status: "CONFIRMED"` only. After cancellation, the same dates can be reserved again. The API does this in `PATCH /api/reservations/:id/cancel`.

## 10. Transaction

The reservation service starts a session, increments `bookingVersion`, checks overlap, inserts the reservation and commits. See `backend/src/services/reservationService.js`. Atomicity matters because a conflict check that is separate from the insert can accept two overlapping bookings when two requests arrive together.
