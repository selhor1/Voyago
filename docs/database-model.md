# MongoDB data model

Database: `voyago_db`

Voyago uses four collections. Accommodation data is read far more often than it is written, so the fields needed to render a card or a detail page live in one document. Reservations and reviews grow independently, so they are stored separately and point back to the accommodation.

## accommodations

An accommodation document embeds:

- `location` (`city`, `country`, `address`, `coordinates`)
- `rating` (`average`, `count`)
- `host` (`name`, `verified`)
- `rules` (`smokingAllowed`, `petsAllowed`, `checkIn`, `checkOut`)

It also stores arrays:

- `amenities`
- `images`

Other fields include `name`, `slug`, `description`, `type`, `pricePerNight`, `capacity`, `bedrooms`, `bathrooms`, `isActive`, and timestamps.

`bookingVersion` is an internal counter. The booking transaction increments it so two concurrent reservations of the same stay write the same document and one transaction is forced to retry. It is removed from API responses.

### Why embed

Location, rating summary, host and rules are always read with the accommodation and they are small. Embedding avoids a join on every search. Amenities and images are bounded arrays, so they belong in the same document.

`rating` is a denormalized summary. Search and sorting use `rating.average` without reading the `reviews` collection. When a review is posted, the API updates the summary inside a transaction with the review insert. Seeded reviews are folded into that summary with the same incremental formula. The summary can also represent imported ratings that are not stored as individual review documents.

## reservations

A reservation stores:

- `reference` (`VYG-` plus 8 hex characters)
- `user` (`name`, `email`)
- `accommodation` (`id`, `name`, `city`, `country`, `image`)
- `checkIn`, `checkOut` as BSON dates
- `guests`, `numberOfNights`, `pricePerNight`, `totalPrice`
- `status` (`CONFIRMED` or `CANCELLED`)
- timestamps

### Why embed a snapshot and keep a reference

`accommodation.id` is a real ObjectId reference. The reservation also copies the name, city, country and main image.

The copy is a historical snapshot. If an administrator later changes the listing name or price, an existing reservation still shows what the traveler booked. The reservation list does not need a join to display a stay. The ObjectId remains so availability queries and aggregations can group reservations by accommodation.

The user is embedded as name and email because a reservation can be created by a guest who has no account. The email is the lookup key for "My reservations".

## reviews

A review references `accommodation` with an ObjectId. It also stores `user` (`name`, `email`), `rating` (1 to 5), `comment` and `createdAt`.

Reviews are not embedded in the accommodation. A popular stay can accumulate many comments, and embedding an unbounded array would make the accommodation document grow without limit. The detail endpoint joins reviews with `$lookup`.

## users

A user stores `name`, `email`, a bcrypt `password` hash, `role` (`customer` or `admin`) and `createdAt`. Passwords are never stored in plain text. The hash is removed from JSON responses.

## Validation

Mongoose schemas reject negative prices, capacities outside 1–30, ratings outside the allowed range, and missing required embedded fields. Express validators reject invalid ObjectIds, dates, emails and search parameters before a query runs. The reservation service recalculates nights and the total on the server.

## Indexes

See `backend/scripts/createIndexes.js` and `backend/src/config/indexes.js`.

| Index | Why it exists |
| --- | --- |
| `location.city` | Destination search |
| `pricePerNight` | Price range filters |
| `type` | Accommodation type filter |
| `rating.average` | Rating filter and rating sort |
| `amenities` | Multikey index for `$all` equipment filters |
| `slug` unique | Stable public identifier |
| compound search index | Common explore query: active stays in a city, then type, capacity, price and rating |
| reservation `reference` unique | Public reservation lookup |
| reservation `accommodation.id + status + checkIn + checkOut` | Overlap detection |
| reservation `user.email` | My reservations |
| user `email` unique | Login |
| review `accommodation` | Reviews of one stay |

A compound index is used from the left. Equality on `isActive`, `location.city` and `type` can use the search index. The first range, for example `capacity >= 2`, is the last key the index can apply efficiently. Later keys such as price may still be filtered after the index scan. Single-field indexes cover searches that do not start with a city.

Indexes speed reads and slow writes slightly. The set above matches queries the application actually runs. It does not index every field.

## Availability rule

Check-in is inclusive and check-out is exclusive. Two confirmed reservations overlap when:

```text
existing.checkIn < requested.checkOut
AND
existing.checkOut > requested.checkIn
```

A stay that ends on 23 December and another that starts on 23 December are compatible. Cancelled reservations are ignored.

## Transaction

Creating a reservation:

1. Starts a session and a transaction with snapshot read concern and majority write concern.
2. Increments `bookingVersion` on the active accommodation. This is the write that makes concurrent bookings of the same stay conflict.
3. Validates dates, capacity, nights and the server-side total.
4. Looks for a confirmed overlap.
5. Inserts the reservation.
6. Commits, or aborts and retries a transient write conflict.

Snapshot isolation alone would not be enough. Two transactions can both read "no overlap" and both insert different reservation documents, because those inserts do not write the same document. The `bookingVersion` increment closes that gap. If the retry budget is exhausted, the API returns 503 and the client can try again.

The local MongoDB process must be a replica set. Transactions are not available on a standalone `mongod`.
