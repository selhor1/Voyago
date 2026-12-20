import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-voyago";
process.env.JWT_EXPIRES_IN = "1h";
process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/voyago_test?replicaSet=rs0";
process.env.FRONTEND_ORIGIN = "http://localhost:5173";

const { ensureReplicaSet } = await import("../scripts/ensureReplicaSet.js");
const { connectDb, disconnectDb } = await import("../src/config/db.js");
const { getEnv } = await import("../src/config/env.js");
const { app } = await import("../src/app.js");
const { Accommodation } = await import("../src/models/Accommodation.js");
const { Reservation } = await import("../src/models/Reservation.js");
const { Review } = await import("../src/models/Review.js");
const { User } = await import("../src/models/User.js");

function iso(daysFromToday) {
  const now = new Date();
  const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysFromToday));
  return date.toISOString().slice(0, 10);
}

function stayPayload(overrides = {}) {
  return {
    name: "Test Riad Atlas",
    description: "A quiet test riad used only by the automated reservation suite.",
    location: {
      city: "Testville",
      country: "Morocco",
      address: "1 Test Street",
      coordinates: { latitude: 31.6, longitude: -7.9 },
    },
    type: "Riad",
    pricePerNight: 200,
    capacity: 4,
    bedrooms: 2,
    bathrooms: 1,
    amenities: ["WiFi", "Breakfast", "Air Conditioning"],
    images: ["https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80"],
    host: { name: "Test Host", verified: true },
    rules: { smokingAllowed: false, petsAllowed: false, checkIn: "15:00", checkOut: "11:00" },
    ...overrides,
  };
}

async function createStay(token, overrides) {
  const response = await request(app)
    .post("/api/accommodations")
    .set("Authorization", `Bearer ${token}`)
    .send(stayPayload(overrides));
  assert.equal(response.status, 201, JSON.stringify(response.body));
  return response.body.data;
}

test.before(async () => {
  await ensureReplicaSet();
  await connectDb(getEnv().mongodbUri);
  await Promise.all([
    Accommodation.deleteMany({}),
    Reservation.deleteMany({}),
    Review.deleteMany({}),
    User.deleteMany({}),
  ]);
});

test.after(async () => {
  await Promise.all([
    Accommodation.deleteMany({}),
    Reservation.deleteMany({}),
    Review.deleteMany({}),
    User.deleteMany({}),
  ]);
  await disconnectDb();
});

test("connects to MongoDB", () => {
  assert.equal(Accommodation.db.readyState, 1);
});

test("accommodation search, filters, validation and admin authorization", async () => {
  const admin = await request(app).post("/api/auth/register").send({
    name: "Admin Hopeful",
    email: "admin-hopeful@example.com",
    password: "Secret123",
  });
  assert.equal(admin.status, 201);
  assert.equal(admin.body.data.user.role, "customer");

  const customerToken = admin.body.data.token;
  const denied = await request(app)
    .post("/api/accommodations")
    .set("Authorization", `Bearer ${customerToken}`)
    .send(stayPayload());
  assert.equal(denied.status, 403);

  const missing = await request(app).post("/api/accommodations").send(stayPayload());
  assert.equal(missing.status, 401);

  const bcrypt = (await import("bcryptjs")).default;
  await User.create({
    name: "Test Admin",
    email: "test-admin@example.com",
    password: await bcrypt.hash("Admin1234!", 10),
    role: "admin",
  });
  const login = await request(app).post("/api/auth/login").send({
    email: "test-admin@example.com",
    password: "Admin1234!",
  });
  assert.equal(login.status, 200);
  const token = login.body.data.token;

  const marrakech = await createStay(token, {
    name: "Test Medina House",
    location: {
      city: "Marrakech",
      country: "Morocco",
      address: "Medina",
      coordinates: { latitude: 31.63, longitude: -7.98 },
    },
    pricePerNight: 350,
    amenities: ["WiFi", "Swimming Pool", "Breakfast"],
    capacity: 5,
  });
  const cheap = await createStay(token, {
    name: "Test Budget Rooms",
    type: "Hostel",
    pricePerNight: 90,
    capacity: 8,
    amenities: ["WiFi", "Kitchen"],
    location: {
      city: "Fes",
      country: "Morocco",
      address: "Medina",
      coordinates: { latitude: 34.02, longitude: -5.01 },
    },
  });
  assert.ok(marrakech._id);
  assert.ok(cheap._id);

  const byCity = await request(app).get("/api/accommodations/search").query({ city: "Marrakech" });
  assert.equal(byCity.status, 200);
  assert.ok(byCity.body.data.some((item) => item.name === "Test Medina House"));
  assert.ok(byCity.body.data.every((item) => item.location.city === "Marrakech"));

  const byPrice = await request(app).get("/api/accommodations").query({ minPrice: 300, maxPrice: 400 });
  assert.equal(byPrice.status, 200);
  assert.ok(byPrice.body.data.some((item) => item._id === marrakech._id));
  assert.ok(byPrice.body.data.every((item) => item.pricePerNight >= 300 && item.pricePerNight <= 400));

  const byAmenities = await request(app).get("/api/accommodations/search").query({ amenities: "WiFi,Swimming Pool" });
  assert.equal(byAmenities.status, 200);
  assert.ok(byAmenities.body.data.every((item) => item.amenities.includes("WiFi") && item.amenities.includes("Swimming Pool")));

  const invalidPrice = await request(app).get("/api/accommodations/search").query({ minPrice: -5 });
  assert.equal(invalidPrice.status, 400);

  const invalidType = await request(app).get("/api/accommodations/search").query({ type: "Castle" });
  assert.equal(invalidType.status, 400);

  const badId = await request(app).get("/api/accommodations/not-an-object-id");
  assert.equal(badId.status, 400);

  const me = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`);
  assert.equal(me.status, 200);
  assert.equal(me.body.data.email, "test-admin@example.com");
});

test("reservation dates, capacity, overlap, consecutive stays and cancellation", async () => {
  const bcrypt = (await import("bcryptjs")).default;
  let admin = await User.findOne({ email: "test-admin@example.com" });
  if (!admin) {
    admin = await User.create({
      name: "Test Admin",
      email: "test-admin@example.com",
      password: await bcrypt.hash("Admin1234!", 10),
      role: "admin",
    });
  }
  const login = await request(app).post("/api/auth/login").send({
    email: "test-admin@example.com",
    password: "Admin1234!",
  });
  const token = login.body.data.token;
  const stay = await createStay(token, { name: "Test Availability Riad", pricePerNight: 150, capacity: 3 });

  const badDates = await request(app).post("/api/reservations").send({
    accommodationId: stay._id,
    checkIn: iso(10),
    checkOut: iso(8),
    guests: 2,
    guestName: "Nora",
    guestEmail: "nora@example.com",
  });
  assert.equal(badDates.status, 400);

  const tooManyGuests = await request(app).post("/api/reservations").send({
    accommodationId: stay._id,
    checkIn: iso(10),
    checkOut: iso(12),
    guests: 9,
    guestName: "Nora",
    guestEmail: "nora@example.com",
  });
  assert.equal(tooManyGuests.status, 400);

  const first = await request(app).post("/api/reservations").send({
    accommodationId: stay._id,
    checkIn: iso(10),
    checkOut: iso(13),
    guests: 2,
    guestName: "Nora",
    guestEmail: "nora@example.com",
  });
  assert.equal(first.status, 201, JSON.stringify(first.body));
  assert.equal(first.body.data.numberOfNights, 3);
  assert.equal(first.body.data.totalPrice, 450);
  assert.equal(first.body.data.status, "CONFIRMED");
  assert.match(first.body.data.reference, /^VYG-[A-F0-9]{8}$/);

  const overlap = await request(app).post("/api/reservations").send({
    accommodationId: stay._id,
    checkIn: iso(12),
    checkOut: iso(15),
    guests: 2,
    guestName: "Samir",
    guestEmail: "samir@example.com",
  });
  assert.equal(overlap.status, 409);

  const consecutive = await request(app).post("/api/reservations").send({
    accommodationId: stay._id,
    checkIn: iso(13),
    checkOut: iso(15),
    guests: 1,
    guestName: "Samir",
    guestEmail: "samir@example.com",
  });
  assert.equal(consecutive.status, 201, JSON.stringify(consecutive.body));

  const parallel = await Promise.all([
    request(app).post("/api/reservations").send({
      accommodationId: stay._id,
      checkIn: iso(20),
      checkOut: iso(23),
      guests: 2,
      guestName: "Lina",
      guestEmail: "lina@example.com",
    }),
    request(app).post("/api/reservations").send({
      accommodationId: stay._id,
      checkIn: iso(21),
      checkOut: iso(24),
      guests: 2,
      guestName: "Adam",
      guestEmail: "adam@example.com",
    }),
  ]);
  const statuses = parallel.map((response) => response.status).sort();
  assert.deepEqual(statuses, [201, 409]);

  const cancel = await request(app).patch(`/api/reservations/${first.body.data._id}/cancel`).send({
    email: "nora@example.com",
  });
  assert.equal(cancel.status, 200);
  assert.equal(cancel.body.data.status, "CANCELLED");

  const restored = await request(app).post("/api/reservations").send({
    accommodationId: stay._id,
    checkIn: iso(10),
    checkOut: iso(12),
    guests: 2,
    guestName: "Nora",
    guestEmail: "nora@example.com",
  });
  assert.equal(restored.status, 201, JSON.stringify(restored.body));

  const stranger = await request(app).patch(`/api/reservations/${restored.body.data._id}/cancel`).send({
    email: "someone-else@example.com",
  });
  assert.equal(stranger.status, 403);
});
