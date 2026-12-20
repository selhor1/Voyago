# Architecture

Voyago is a local three-tier application.

```text
React (Vite, Tailwind, React Router, Axios)
        |
        |  HTTP JSON, /api
        v
Express REST API (Node.js, Mongoose, JWT)
        |
        v
MongoDB replica set rs0, database voyago_db
```

## Frontend

The React app is served by Vite on port 5173. During development, Vite proxies `/api` to `http://127.0.0.1:5000`, so the browser never needs the MongoDB connection string.

Pages:

- `/` home and search
- `/explore` filtered catalog
- `/accommodations/:id` details, availability and reservation
- `/reservations` reservations for the signed-in email, or a guest lookup by booking email
- `/about`
- `/login`
- `/admin` dashboard, limited to the admin role

The interface calls the API for every catalog, availability, reservation and statistic. It does not keep the catalog in `localStorage`.

## Backend

`src/server.js` connects to MongoDB and starts Express.

- `routes` map URLs to controllers
- `validators` check request shape
- `controllers` translate HTTP to service calls
- `services` contain search, booking, review and aggregation logic
- `models` define Mongoose schemas and indexes
- `middleware` handles JWT, roles, validation errors and safe error responses

Admin routes require a Bearer token and the `admin` role. A customer token is not enough.

## Authentication

`POST /api/auth/login` compares the password with the stored bcrypt hash and returns a JWT. The frontend stores that token and sends it as `Authorization: Bearer ...`.

This is demonstration authentication for the module. It is not a production identity system: there is no password reset, no refresh-token rotation and no email verification.

Guests may create a reservation with a name and email, then look up that reservation list with the same email. A signed-in customer cannot open another traveler's list.

## Reservation flow

The detail page asks `GET /api/accommodations/:id/availability` while the traveler chooses dates. That check is informative. `POST /api/reservations` repeats every validation and performs the transactional overlap check. The total returned by the API is the amount stored on the reservation.

## Local database

`docker-compose.yml` describes a MongoDB 7 container started with `--replSet rs0`. `backend/scripts/ensureReplicaSet.js` initiates `rs0` with member `127.0.0.1:27017` so a process on the host can use the published port.

If the installed `docker-compose` client is too old for the Docker daemon, the same container can be started with `docker run`, as described in the README.
