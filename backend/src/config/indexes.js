/**
 * Index definitions shared by Mongoose schemas and scripts/createIndexes.js.
 * Each index matches a real query in the search or booking flow.
 */
export const accommodationIndexes = [
  {
    fields: { "location.city": 1 },
    options: { name: "idx_accommodation_city" },
  },
  {
    fields: { pricePerNight: 1 },
    options: { name: "idx_accommodation_price" },
  },
  {
    fields: { type: 1 },
    options: { name: "idx_accommodation_type" },
  },
  {
    fields: { "rating.average": -1 },
    options: { name: "idx_accommodation_rating" },
  },
  {
    fields: { amenities: 1 },
    options: { name: "idx_accommodation_amenities" },
  },
  {
    fields: { slug: 1 },
    options: { name: "idx_accommodation_slug", unique: true },
  },
  {
    // Prefix of the explore form: active stays in a city, then type, capacity, price and rating.
    fields: {
      isActive: 1,
      "location.city": 1,
      type: 1,
      capacity: 1,
      pricePerNight: 1,
      "rating.average": -1,
    },
    options: { name: "idx_accommodation_search" },
  },
];

export const reservationIndexes = [
  {
    fields: { reference: 1 },
    options: { name: "idx_reservation_reference", unique: true },
  },
  {
    // Overlap check: equality on accommodation + status, then the two date bounds.
    fields: {
      "accommodation.id": 1,
      status: 1,
      checkIn: 1,
      checkOut: 1,
    },
    options: { name: "idx_reservation_availability" },
  },
  {
    fields: { "user.email": 1, createdAt: -1 },
    options: { name: "idx_reservation_user_email" },
  },
];

export const userIndexes = [
  {
    fields: { email: 1 },
    options: { name: "idx_user_email", unique: true },
  },
];

export const reviewIndexes = [
  {
    fields: { accommodation: 1, createdAt: -1 },
    options: { name: "idx_review_accommodation" },
  },
];

export function applyIndexes(schema, definitions) {
  for (const definition of definitions) {
    schema.index(definition.fields, definition.options);
  }
}
