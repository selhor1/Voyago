import mongoose from "mongoose";
import { Accommodation } from "../models/Accommodation.js";
import { Reservation } from "../models/Reservation.js";
import { ApiError } from "../utils/ApiError.js";
import { parseDateOnly, assertStayRange } from "../utils/dates.js";
import { slugify } from "../utils/slug.js";
import { AMENITIES, ACCOMMODATION_TYPES, MAX_PAGE_LIMIT } from "../constants.js";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function numericQuery(value) {
  if (value === undefined || value === null || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function sortStage(sort) {
  if (sort === "price_asc") return { pricePerNight: 1, _id: 1 };
  if (sort === "price_desc") return { pricePerNight: -1, _id: 1 };
  return { "rating.average": -1, "rating.count": -1, _id: 1 };
}

export function buildAccommodationFilter(query, { includeInactive = false } = {}) {
  const filter = {};
  if (!includeInactive) filter.isActive = true;

  if (query.city) {
    filter["location.city"] = { $regex: escapeRegex(query.city.trim()), $options: "i" };
  }
  if (query.type) {
    if (!ACCOMMODATION_TYPES.includes(query.type)) {
      throw new ApiError(400, "Unknown accommodation type.");
    }
    filter.type = query.type;
  }
  const minPrice = numericQuery(query.minPrice);
  const maxPrice = numericQuery(query.maxPrice);
  if (minPrice != null || maxPrice != null) {
    filter.pricePerNight = {};
    if (minPrice != null) {
      if (minPrice < 0) throw new ApiError(400, "Minimum price cannot be negative.");
      filter.pricePerNight.$gte = minPrice;
    }
    if (maxPrice != null) {
      if (maxPrice < 0) throw new ApiError(400, "Maximum price cannot be negative.");
      filter.pricePerNight.$lte = maxPrice;
    }
    if (
      minPrice != null &&
      maxPrice != null &&
      minPrice > maxPrice
    ) {
      throw new ApiError(400, "Minimum price cannot exceed maximum price.");
    }
  }
  const minRating = numericQuery(query.minRating);
  if (minRating != null) {
    if (minRating < 0 || minRating > 5) throw new ApiError(400, "Minimum rating must be between 0 and 5.");
    filter["rating.average"] = { $gte: minRating };
  }
  const guests = numericQuery(query.guests);
  if (guests != null) {
    if (!Number.isInteger(guests) || guests < 1 || guests > 30) {
      throw new ApiError(400, "Guest count must be an integer between 1 and 30.");
    }
    filter.capacity = { $gte: guests };
  }
  if (query.amenities) {
    const amenities = String(query.amenities)
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    const unknown = amenities.filter((item) => !AMENITIES.includes(item));
    if (unknown.length) {
      throw new ApiError(400, `Unknown amenities: ${unknown.join(", ")}.`);
    }
    if (amenities.length) filter.amenities = { $all: amenities };
  }
  return filter;
}

function paging(query) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(MAX_PAGE_LIMIT, Math.max(1, Number(query.limit) || 9));
  return { page, limit, skip: (page - 1) * limit };
}

function availabilityLookup(checkIn, checkOut) {
  return {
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
        { $project: { _id: 1 } },
      ],
      as: "conflicts",
    },
  };
}

export async function searchAccommodations(query, options = {}) {
  const filter = buildAccommodationFilter(query, options);
  const { page, limit, skip } = paging(query);
  const sort = sortStage(query.sort);

  let checkIn;
  let checkOut;
  if (query.checkIn || query.checkOut) {
    if (!query.checkIn || !query.checkOut) {
      throw new ApiError(400, "Provide both check-in and check-out to filter by availability.");
    }
    checkIn = parseDateOnly(query.checkIn, "Check-in");
    checkOut = parseDateOnly(query.checkOut, "Check-out");
    assertStayRange(checkIn, checkOut);
  }

  if (!checkIn) {
    const [total, data] = await Promise.all([
      Accommodation.countDocuments(filter),
      Accommodation.find(filter)
        .select("-bookingVersion")
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);
    return { data, meta: { total, page, limit, pages: Math.ceil(total / limit) || 0 } };
  }

  const [result] = await Accommodation.aggregate([
    { $match: filter },
    availabilityLookup(checkIn, checkOut),
    { $match: { conflicts: { $size: 0 } } },
    { $project: { conflicts: 0, bookingVersion: 0 } },
    { $sort: sort },
    {
      $facet: {
        metadata: [{ $count: "total" }],
        data: [{ $skip: skip }, { $limit: limit }],
      },
    },
  ]);

  const total = result?.metadata?.[0]?.total || 0;
  return { data: result?.data || [], meta: { total, page, limit, pages: Math.ceil(total / limit) || 0 } };
}

export async function getFeatured(limit = 6) {
  return Accommodation.find({ isActive: true })
    .select("-bookingVersion")
    .sort({ "rating.average": -1, "rating.count": -1 })
    .limit(limit)
    .lean();
}

export async function getDestinations() {
  return Accommodation.aggregate([
    { $match: { isActive: true } },
    {
      $group: {
        _id: { city: "$location.city", country: "$location.country" },
        accommodations: { $sum: 1 },
        averagePrice: { $avg: "$pricePerNight" },
        averageRating: { $avg: "$rating.average" },
        image: { $first: { $arrayElemAt: ["$images", 0] } },
      },
    },
    { $sort: { accommodations: -1, "_id.city": 1 } },
    {
      $project: {
        _id: 0,
        city: "$_id.city",
        country: "$_id.country",
        accommodations: 1,
        averagePrice: { $round: ["$averagePrice", 0] },
        averageRating: { $round: ["$averageRating", 2] },
        image: 1,
      },
    },
  ]);
}

export async function getMeta() {
  const [cities, types, amenities] = await Promise.all([
    Accommodation.distinct("location.city", { isActive: true }),
    Accommodation.distinct("type", { isActive: true }),
    Accommodation.distinct("amenities", { isActive: true }),
  ]);
  return {
    cities: cities.sort(),
    types: types.sort(),
    amenities: amenities.sort(),
  };
}

export async function getById(id, { allowInactive = false } = {}) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "The identifier is not a valid ObjectId.");
  }
  const objectId = new mongoose.Types.ObjectId(id);
  const match = allowInactive ? { _id: objectId } : { _id: objectId, isActive: true };
  const [accommodation] = await Accommodation.aggregate([
    { $match: match },
    {
      $lookup: {
        from: "reviews",
        let: { accId: "$_id" },
        pipeline: [
          { $match: { $expr: { $eq: ["$accommodation", "$$accId"] } } },
          { $sort: { createdAt: -1 } },
          { $limit: 12 },
          { $project: { __v: 0 } },
        ],
        as: "reviews",
      },
    },
    { $project: { bookingVersion: 0 } },
  ]);
  if (!accommodation) throw new ApiError(404, "Accommodation not found.");
  return accommodation;
}

export async function checkAvailability(id, query) {
  const accommodation = await Accommodation.findOne({ _id: id, isActive: true }).select("capacity pricePerNight name");
  if (!accommodation) throw new ApiError(404, "Accommodation not found.");
  const checkIn = parseDateOnly(query.checkIn, "Check-in");
  const checkOut = parseDateOnly(query.checkOut, "Check-out");
  const nights = assertStayRange(checkIn, checkOut);
  const guests = query.guests != null ? Number(query.guests) : 1;
  if (!Number.isInteger(guests) || guests < 1) {
    throw new ApiError(400, "Guest count must be a positive integer.");
  }
  if (guests > accommodation.capacity) {
    throw new ApiError(400, `This stay hosts at most ${accommodation.capacity} guests.`);
  }
  const conflict = await Reservation.findOne({
    "accommodation.id": accommodation._id,
    status: "CONFIRMED",
    checkIn: { $lt: checkOut },
    checkOut: { $gt: checkIn },
  }).select("_id checkIn checkOut");
  return {
    available: !conflict,
    nights,
    pricePerNight: accommodation.pricePerNight,
    totalPrice: nights * accommodation.pricePerNight,
    capacity: accommodation.capacity,
  };
}

function uniqueSlug(name, city) {
  const base = slugify(`${name}-${city}`) || "stay";
  return `${base}-${Math.random().toString(36).slice(2, 7)}`;
}

export async function createAccommodation(payload) {
  const doc = await Accommodation.create({
    ...payload,
    slug: uniqueSlug(payload.name, payload.location.city),
    rating: payload.rating || { average: 0, count: 0 },
    host: { name: payload.host.name, verified: Boolean(payload.host.verified) },
    rules: {
      smokingAllowed: Boolean(payload.rules?.smokingAllowed),
      petsAllowed: Boolean(payload.rules?.petsAllowed),
      checkIn: payload.rules?.checkIn || "15:00",
      checkOut: payload.rules?.checkOut || "11:00",
    },
  });
  return doc.toJSON();
}

export async function updateAccommodation(id, payload) {
  const existing = await Accommodation.findById(id);
  if (!existing) throw new ApiError(404, "Accommodation not found.");
  existing.set({
    ...payload,
    slug: existing.slug,
    rating: existing.rating,
    bookingVersion: existing.bookingVersion,
  });
  await existing.save();
  return existing.toJSON();
}

export async function addAmenity(id, amenity) {
  const updated = await Accommodation.findOneAndUpdate(
    { _id: id },
    { $addToSet: { amenities: amenity } },
    { new: true }
  ).select("-bookingVersion");
  if (!updated) throw new ApiError(404, "Accommodation not found.");
  return updated;
}

export async function removeAccommodation(id) {
  const blocking = await Reservation.countDocuments({
    "accommodation.id": id,
    status: "CONFIRMED",
    checkOut: { $gt: new Date() },
  });
  if (blocking > 0) {
    const hidden = await Accommodation.findByIdAndUpdate(id, { isActive: false }, { new: true }).select("-bookingVersion");
    if (!hidden) throw new ApiError(404, "Accommodation not found.");
    return { deleted: false, deactivated: true, accommodation: hidden };
  }
  const deleted = await Accommodation.findByIdAndDelete(id);
  if (!deleted) throw new ApiError(404, "Accommodation not found.");
  return { deleted: true, deactivated: false };
}
