import { Accommodation } from "../models/Accommodation.js";
import { Reservation } from "../models/Reservation.js";

export async function overview() {
  const [accommodationStats] = await Accommodation.aggregate([
    {
      $group: {
        _id: null,
        totalAccommodations: { $sum: 1 },
        activeAccommodations: { $sum: { $cond: ["$isActive", 1, 0] } },
        averageRating: { $avg: "$rating.average" },
      },
    },
  ]);

  const [reservationStats] = await Reservation.aggregate([
    {
      $group: {
        _id: null,
        totalReservations: { $sum: 1 },
        confirmedReservations: {
          $sum: { $cond: [{ $eq: ["$status", "CONFIRMED"] }, 1, 0] },
        },
        cancelledReservations: {
          $sum: { $cond: [{ $eq: ["$status", "CANCELLED"] }, 1, 0] },
        },
        confirmedRevenue: {
          $sum: { $cond: [{ $eq: ["$status", "CONFIRMED"] }, "$totalPrice", 0] },
        },
      },
    },
  ]);

  const popularDestinations = await Reservation.aggregate([
    { $match: { status: "CONFIRMED" } },
    {
      $group: {
        _id: "$accommodation.city",
        reservations: { $sum: 1 },
      },
    },
    { $sort: { reservations: -1, _id: 1 } },
    { $limit: 5 },
    { $project: { _id: 0, city: "$_id", reservations: 1 } },
  ]);

  return {
    totalAccommodations: accommodationStats?.totalAccommodations || 0,
    activeAccommodations: accommodationStats?.activeAccommodations || 0,
    averageRating: Number((accommodationStats?.averageRating || 0).toFixed(2)),
    totalReservations: reservationStats?.totalReservations || 0,
    confirmedReservations: reservationStats?.confirmedReservations || 0,
    cancelledReservations: reservationStats?.cancelledReservations || 0,
    confirmedRevenue: reservationStats?.confirmedRevenue || 0,
    popularDestinations,
  };
}

export async function ratingsByDestination() {
  return Accommodation.aggregate([
    { $match: { isActive: true } },
    {
      $group: {
        _id: "$location.city",
        averageRating: { $avg: "$rating.average" },
        accommodations: { $sum: 1 },
        averagePrice: { $avg: "$pricePerNight" },
      },
    },
    { $sort: { averageRating: -1, _id: 1 } },
    {
      $project: {
        _id: 0,
        city: "$_id",
        averageRating: { $round: ["$averageRating", 2] },
        accommodations: 1,
        averagePrice: { $round: ["$averagePrice", 0] },
      },
    },
  ]);
}

export async function reservationStatistics() {
  const [totals] = await Reservation.aggregate([
    {
      $group: {
        _id: null,
        reservations: { $sum: 1 },
        confirmed: { $sum: { $cond: [{ $eq: ["$status", "CONFIRMED"] }, 1, 0] } },
        cancelled: { $sum: { $cond: [{ $eq: ["$status", "CANCELLED"] }, 1, 0] } },
        revenue: { $sum: { $cond: [{ $eq: ["$status", "CONFIRMED"] }, "$totalPrice", 0] } },
      },
    },
    { $project: { _id: 0 } },
  ]);

  const perDestination = await Reservation.aggregate([
    { $match: { status: "CONFIRMED" } },
    {
      $group: {
        _id: "$accommodation.city",
        reservations: { $sum: 1 },
        revenue: { $sum: "$totalPrice" },
      },
    },
    { $sort: { reservations: -1, revenue: -1 } },
    { $project: { _id: 0, city: "$_id", reservations: 1, revenue: 1 } },
  ]);

  const topAccommodations = await Reservation.aggregate([
    { $match: { status: "CONFIRMED" } },
    {
      $group: {
        _id: "$accommodation.id",
        name: { $first: "$accommodation.name" },
        city: { $first: "$accommodation.city" },
        reservations: { $sum: 1 },
        revenue: { $sum: "$totalPrice" },
      },
    },
    { $sort: { reservations: -1, revenue: -1 } },
    { $limit: 8 },
    {
      $project: {
        _id: 0,
        accommodationId: "$_id",
        name: 1,
        city: 1,
        reservations: 1,
        revenue: 1,
      },
    },
  ]);

  return {
    reservations: totals?.reservations || 0,
    confirmed: totals?.confirmed || 0,
    cancelled: totals?.cancelled || 0,
    revenue: totals?.revenue || 0,
    perDestination,
    topAccommodations,
  };
}

export async function explainCityPriceQuery() {
  // Equality prefix matches idx_accommodation_search: isActive, city, type.
  // The capacity range is the first inequality, which is the useful part of that index.
  return Accommodation.find({
    isActive: true,
    "location.city": "Marrakech",
    type: "Riad",
    capacity: { $gte: 2 },
    pricePerNight: { $lte: 1500 },
  }).explain("executionStats");
}
