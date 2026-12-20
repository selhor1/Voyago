# Voyago

Discover places. Experience more.

Voyago is a tourism accommodation search and reservation platform for the university module **NoSQL Databases**. Travelers search stays in Morocco, check availability, and create simulated reservations. The catalog, filters, availability checks and dashboard statistics are served by a REST API backed by MongoDB.

This is an academic demonstration. Reservations are simulated. No payment is processed. The sign-in flow is not production-grade identity management.

## Features

- Search by destination, dates, budget, type, capacity, rating and equipment
- Sort by lowest price, highest price or highest rating
- Accommodation details with photographs, rules, reviews and a live price total
- Availability checks against confirmed reservations
- Reservation creation with server-side price calculation
- Rejection of overlapping confirmed reservations, including simultaneous booking attempts
- Cancellation that releases the dates
- Demo customer and admin accounts
- Admin dashboard fed by MongoDB aggregations
- Accommodation create, edit and delete
- Reservation status updates

## Technologies

- React, Vite, JavaScript, Tailwind CSS, React Router, Axios, Lucide React
- Node.js, Express, Mongoose
- MongoDB replica set, aggregation pipelines, indexes, embedded documents
- Docker for the local MongoDB process
- Postman collection in `postman/Voyago.postman_collection.json`

## Architecture

```text
React (port 5173) → REST API /api (port 5000) → MongoDB voyago_db
```

Vite proxies `/api` to the backend during development. The frontend never receives the MongoDB connection string or the JWT secret.

See `docs/architecture.md`.

## MongoDB data model

Database: `voyago_db`

| Collection | Role |
| --- | --- |
| `accommodations` | Stay documents with embedded location, rating, host and rules, plus amenity and image arrays |
| `reservations` | Bookings that reference an accommodation and keep a snapshot of its name and city |
| `reviews` | Written ratings that reference an accommodation |
| `users` | Demo accounts with bcrypt password hashes and a role |

A reservation embeds a copy of the accommodation name, city, country and image so the booking remains readable if the listing later changes. The ObjectId is kept for availability queries. Reviews are not embedded because their number is unbounded.

The French modeling notes are in `docs/explication-technique.md`. The English model notes are in `docs/database-model.md`. Query examples are in `docs/mongodb-queries.md`.

## Installation

Requirements: Node.js 20+, Docker.

```bash
git clone <repository-url>
cd Voyago
```

### MongoDB setup

`docker-compose.yml` starts MongoDB 7 as replica set `rs0`. Transactions used by reservations require a replica set.

```bash
docker compose up -d
```

On this development machine the older `docker-compose` client could not talk to the Docker daemon. The same container was started with:

```bash
docker volume create voyago_mongo_data
docker run -d --name voyago-mongodb --restart unless-stopped \
  -p 27017:27017 \
  -v voyago_mongo_data:/data/db \
  mongo:7.0 mongod --replSet rs0 --bind_ip_all
```

If the container already exists:

```bash
docker start voyago-mongodb
```

### Environment configuration

```bash
cp backend/.env.example backend/.env
```

Default local values:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/voyago_db?replicaSet=rs0
JWT_SECRET=replace-with-a-long-random-string
JWT_EXPIRES_IN=7d
FRONTEND_ORIGIN=http://localhost:5173
```

Do not commit `backend/.env`.

### Database initialization and seed

```bash
cd backend
npm install
npm run seed
```

`npm run seed` initiates replica set `rs0` if needed, recreates the indexes, and inserts:

- 120 accommodations across Marrakech, Casablanca, Rabat, Fes, Tangier, Agadir, Essaouira, Chefchaouen, Ouarzazate and Ifrane
- 120 reviews
- 15 seeded reservations
- the demo customer and admin accounts

Later demonstration bookings can increase the live reservation and review counts. On 19 December 2026 the running database contained 120 accommodations, 19 reservations and 122 reviews.

Indexes can be recreated on their own:

```bash
npm run indexes
```

The important queries can be executed with:

```bash
npm run queries
mongosh "mongodb://127.0.0.1:27017/voyago_db?replicaSet=rs0" scripts/queries.mongosh.js
```

`npm run queries` adds `Fireplace` to one Ifrane villa with `$addToSet`.

### Backend startup

```bash
cd backend
npm run dev
```

API: `http://localhost:5000/api/health`

### Frontend startup

```bash
cd frontend
npm install
npm run dev
```

Interface: `http://localhost:5173`

## API endpoints

All responses use `{ success, data }` or `{ success: false, message }`.

### Accommodations

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/accommodations` | Public search |
| GET | `/api/accommodations/search` | Public search |
| GET | `/api/accommodations/featured` | Public |
| GET | `/api/accommodations/destinations` | Public |
| GET | `/api/accommodations/meta` | Public filter values |
| GET | `/api/accommodations/:id` | Public, includes reviews via `$lookup` |
| GET | `/api/accommodations/:id/availability` | Public |
| POST | `/api/accommodations` | Admin |
| PUT | `/api/accommodations/:id` | Admin |
| PATCH | `/api/accommodations/:id/amenities` | Admin, `$addToSet` |
| DELETE | `/api/accommodations/:id` | Admin |

Search parameters: `city`, `minPrice`, `maxPrice`, `type`, `minRating`, `guests`, `amenities`, `checkIn`, `checkOut`, `sort`, `page`, `limit`.

### Reservations

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/reservations` | Public guest or signed-in user |
| GET | `/api/reservations` | Admin |
| GET | `/api/reservations/:id` | Public by id |
| GET | `/api/reservations/user/:email` | Guest lookup by email, signed-in owner, or admin |
| PATCH | `/api/reservations/:id/cancel` | Owner email or admin |
| PATCH | `/api/reservations/:id/status` | Admin |

Check-in is inclusive and check-out is exclusive. The server calculates nights and the total. A confirmed overlap returns HTTP 409.

### Reviews, statistics and authentication

| Method | Path |
| --- | --- |
| GET | `/api/reviews/:accommodationId` |
| POST | `/api/reviews` |
| GET | `/api/statistics/overview` |
| GET | `/api/statistics/destinations` |
| GET | `/api/statistics/reservations` |
| POST | `/api/auth/register` |
| POST | `/api/auth/login` |
| GET | `/api/auth/me` |

## Tests

```bash
cd backend
npm test
```

The tests use the `voyago_test` database on the same replica set. They do not delete `voyago_db`.

Last execution on 19 December 2026:

```text
ok 1 - connects to MongoDB
ok 2 - accommodation search, filters, validation and admin authorization
ok 3 - reservation dates, capacity, overlap, consecutive stays and cancellation
# tests 3
# pass 3
# fail 0
```

Those three cases cover MongoDB connection, accommodation creation, city search, price filtering, amenity filtering, invalid search parameters, reservation creation, date validation, guest capacity, overlapping rejection, consecutive stays, cancellation with availability restoration, a simultaneous overlapping booking, and admin authorization.

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Customer | `demo@voyago.com` | `Demo1234!` |
| Admin | `admin@voyago.com` | `Admin1234!` |

A seeded confirmed stay blocks one Marrakech hostel from 20 June 2027 to 24 June 2027.

## Screenshots

Interface captures used in the academic report are stored in `docs/screenshots/`:

- `01-home.png` — home page and destination search
- `02-explore.png` — multicriteria filters
- `05-explore-results.png` — filtered Marrakech riads
- `03-stay.png` — accommodation details
- `04-availability.png` — availability and server-side total
- `06-reservations.png` — reservation list
- `07-login.png` — demo sign-in
- `08-admin.png` — admin dashboard aggregations
- `09-admin-reservations.png` — reservation management

## Academic requirements

| Requirement | Where it is implemented |
| --- | --- |
| Real MongoDB use | `backend/src/config/db.js`, models, services |
| Document-oriented modeling | `accommodations`, `reservations`, `reviews`, `users` |
| Embedded documents | location, rating, host, rules, reservation snapshot |
| Arrays | amenities, images |
| Referenced documents | reservation `accommodation.id`, review `accommodation` |
| CRUD | accommodation and reservation routes |
| At least five advanced operations | search, availability aggregation, rating aggregation, reservation statistics, `$lookup`, `explain`, `$addToSet`, cancellation, transaction |
| MongoDB-specific features | aggregation, indexes, transactions, `$lookup`, array operators |
| Indexing | `backend/src/config/indexes.js`, `backend/scripts/createIndexes.js` |
| Aggregation pipelines | statistics services and accommodation details |
| REST API | `backend/src/routes` |
| Functional interface | `frontend/src/pages` |
| Validation and errors | Mongoose schemas, express-validator, `errorHandler` |
| At least 100 accommodations | `backend/scripts/seed.js` inserts 120 |
| Reservation conflict prevention | `backend/src/services/reservationService.js` |
| Testing | `backend/tests/api.test.js` |

## Known limitations

- Authentication is a classroom demonstration: hashed passwords and JWTs, without password reset or email verification.
- A guest can look up reservations by the email used at booking time. A signed-in customer can only view that customer's own email.
- Photographs are loaded from Unsplash. If a remote image fails, the interface shows a local fallback illustration.
- The displayed rating is a denormalized summary. It can include imported scores, so it may differ from the average of written reviews.
- Reservation transactions require MongoDB to run as replica set `rs0`.
- If concurrent booking retries are exhausted, the API returns HTTP 503 and the client should try again.
- Deleting an accommodation that still has an upcoming confirmed reservation hides the listing instead of removing the document.
- There is no payment, email delivery or external booking provider.
