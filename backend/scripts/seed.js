import bcrypt from "bcryptjs";
import { getEnv } from "../src/config/env.js";
import { connectDb, disconnectDb } from "../src/config/db.js";
import { Accommodation } from "../src/models/Accommodation.js";
import { Reservation } from "../src/models/Reservation.js";
import { Review } from "../src/models/Review.js";
import { User } from "../src/models/User.js";
import { ensureReplicaSet } from "./ensureReplicaSet.js";
import { buildAccommodations, buildReviews } from "./lib/catalog.js";

function nights(checkIn, checkOut) {
  return Math.round((checkOut - checkIn) / 86_400_000);
}

function stay(checkIn, checkOut, accommodation, user, status) {
  const numberOfNights = nights(checkIn, checkOut);
  return {
    reference: `VYG-SEED${String(Math.abs(hash(accommodation.slug + checkIn.toISOString()))).slice(0, 4).padStart(4, "0")}`.slice(0, 12),
    user,
    accommodation: {
      id: accommodation._id,
      name: accommodation.name,
      city: accommodation.location.city,
      country: accommodation.location.country,
      image: accommodation.images[0],
    },
    checkIn,
    checkOut,
    guests: Math.min(2, accommodation.capacity),
    numberOfNights,
    pricePerNight: accommodation.pricePerNight,
    totalPrice: numberOfNights * accommodation.pricePerNight,
    status,
    createdAt: checkIn,
  };
}

function hash(value) {
  return [...value].reduce((sum, char) => sum + char.charCodeAt(0), 0);
}

const demoUser = { name: "Demo User", email: "demo@voyago.com" };
const travelers = [
  demoUser,
  { name: "Clara Martin", email: "clara.martin@example.com" },
  { name: "Jonas Berg", email: "jonas.berg@example.com" },
  { name: "Ines Duarte", email: "ines.duarte@example.com" },
];

await ensureReplicaSet();
await connectDb(getEnv().mongodbUri);

await Promise.all([
  Accommodation.deleteMany({}),
  Reservation.deleteMany({}),
  Review.deleteMany({}),
  User.deleteMany({}),
]);

const accommodations = await Accommodation.insertMany(buildAccommodations());
const bySlug = new Map(accommodations.map((item) => [item.slug, item]));
const byCityType = (city, type, copy = 0) =>
  accommodations.filter((item) => item.location.city === city && item.type === type)[copy];

const reviewPlans = buildReviews(accommodations.map((item) => ({ slug: item.slug })));
for (const plan of reviewPlans) {
  const accommodation = bySlug.get(plan.accommodationSlug);
  await Review.create({
    accommodation: accommodation._id,
    user: plan.user,
    rating: plan.rating,
    comment: plan.comment,
    createdAt: plan.createdAt,
  });
  const count = accommodation.rating.count;
  const average = accommodation.rating.average;
  const newCount = count + 1;
  const newAverage = Math.round(((average * count + plan.rating) / newCount) * 10) / 10;
  accommodation.rating = { average: newAverage, count: newCount };
  await accommodation.save();
}

const reservationPlans = [
  stay(new Date("2026-03-02T00:00:00.000Z"), new Date("2026-03-06T00:00:00.000Z"), byCityType("Marrakech", "Riad"), demoUser, "CONFIRMED"),
  stay(new Date("2026-04-10T00:00:00.000Z"), new Date("2026-04-12T00:00:00.000Z"), byCityType("Essaouira", "Hotel"), demoUser, "CONFIRMED"),
  stay(new Date("2027-05-12T00:00:00.000Z"), new Date("2027-05-16T00:00:00.000Z"), byCityType("Chefchaouen", "Guesthouse"), demoUser, "CONFIRMED"),
  stay(new Date("2026-02-01T00:00:00.000Z"), new Date("2026-02-03T00:00:00.000Z"), byCityType("Agadir", "Apartment"), demoUser, "CANCELLED"),
  stay(new Date("2026-01-08T00:00:00.000Z"), new Date("2026-01-11T00:00:00.000Z"), byCityType("Marrakech", "Riad"), travelers[1], "CONFIRMED"),
  stay(new Date("2026-06-02T00:00:00.000Z"), new Date("2026-06-05T00:00:00.000Z"), byCityType("Marrakech", "Riad"), travelers[2], "CONFIRMED"),
  stay(new Date("2026-05-03T00:00:00.000Z"), new Date("2026-05-06T00:00:00.000Z"), byCityType("Fes", "Riad"), travelers[1], "CONFIRMED"),
  stay(new Date("2026-07-14T00:00:00.000Z"), new Date("2026-07-18T00:00:00.000Z"), byCityType("Tangier", "Hotel"), travelers[2], "CONFIRMED"),
  stay(new Date("2026-08-01T00:00:00.000Z"), new Date("2026-08-04T00:00:00.000Z"), byCityType("Casablanca", "Hotel"), travelers[3], "CONFIRMED"),
  stay(new Date("2026-09-09T00:00:00.000Z"), new Date("2026-09-12T00:00:00.000Z"), byCityType("Rabat", "Apartment"), travelers[1], "CONFIRMED"),
  stay(new Date("2026-10-02T00:00:00.000Z"), new Date("2026-10-06T00:00:00.000Z"), byCityType("Ouarzazate", "Villa"), travelers[2], "CONFIRMED"),
  stay(new Date("2026-11-11T00:00:00.000Z"), new Date("2026-11-13T00:00:00.000Z"), byCityType("Ifrane", "Guesthouse"), travelers[3], "CONFIRMED"),
  stay(new Date("2027-01-04T00:00:00.000Z"), new Date("2027-01-08T00:00:00.000Z"), byCityType("Marrakech", "Villa"), travelers[1], "CONFIRMED"),
  stay(new Date("2027-02-02T00:00:00.000Z"), new Date("2027-02-05T00:00:00.000Z"), byCityType("Agadir", "Hostel"), travelers[3], "CANCELLED"),
  stay(new Date("2027-06-20T00:00:00.000Z"), new Date("2027-06-24T00:00:00.000Z"), byCityType("Marrakech", "Hostel"), travelers[2], "CONFIRMED"),
];

const usedReferences = new Set();
for (const [index, plan] of reservationPlans.entries()) {
  let reference = `VYG-S${String(index + 1).padStart(7, "0")}`;
  while (usedReferences.has(reference)) reference = `${reference}X`;
  usedReferences.add(reference);
  plan.reference = reference;
  await Reservation.create(plan);
}

await User.create([
  {
    name: "Demo User",
    email: "demo@voyago.com",
    password: await bcrypt.hash("Demo1234!", 10),
    role: "customer",
  },
  {
    name: "Voyago Admin",
    email: "admin@voyago.com",
    password: await bcrypt.hash("Admin1234!", 10),
    role: "admin",
  },
]);

await Promise.all([
  Accommodation.syncIndexes(),
  Reservation.syncIndexes(),
  Review.syncIndexes(),
  User.syncIndexes(),
]);

const [accommodationCount, reservationCount, reviewCount] = await Promise.all([
  Accommodation.countDocuments(),
  Reservation.countDocuments(),
  Review.countDocuments(),
]);

console.log(`Seeded voyago_db with ${accommodationCount} accommodations, ${reservationCount} reservations and ${reviewCount} reviews.`);
console.log("Demo customer: demo@voyago.com / Demo1234!");
console.log("Demo admin:    admin@voyago.com / Admin1234!");
console.log("A confirmed stay already blocks Marrakech Hostel from 2027-06-20 to 2027-06-24.");

await disconnectDb();
