import { asyncHandler } from "../utils/asyncHandler.js";
import * as accommodationService from "../services/accommodationService.js";

export const search = asyncHandler(async (req, res) => {
  const includeInactive = Boolean(req.query.includeInactive) && req.user?.role === "admin";
  const result = await accommodationService.searchAccommodations(req.query, { includeInactive });
  res.json({ success: true, ...result });
});

export const featured = asyncHandler(async (_req, res) => {
  const data = await accommodationService.getFeatured();
  res.json({ success: true, data });
});

export const destinations = asyncHandler(async (_req, res) => {
  const data = await accommodationService.getDestinations();
  res.json({ success: true, data });
});

export const meta = asyncHandler(async (_req, res) => {
  const data = await accommodationService.getMeta();
  res.json({ success: true, data });
});

export const getOne = asyncHandler(async (req, res) => {
  const data = await accommodationService.getById(req.params.id, {
    allowInactive: req.user?.role === "admin",
  });
  res.json({ success: true, data });
});

export const availability = asyncHandler(async (req, res) => {
  const data = await accommodationService.checkAvailability(req.params.id, req.query);
  res.json({ success: true, data });
});

export const create = asyncHandler(async (req, res) => {
  const data = await accommodationService.createAccommodation(req.body);
  res.status(201).json({ success: true, data });
});

export const update = asyncHandler(async (req, res) => {
  const data = await accommodationService.updateAccommodation(req.params.id, req.body);
  res.json({ success: true, data });
});

export const addAmenity = asyncHandler(async (req, res) => {
  const data = await accommodationService.addAmenity(req.params.id, req.body.amenity);
  res.json({ success: true, data });
});

export const remove = asyncHandler(async (req, res) => {
  const data = await accommodationService.removeAccommodation(req.params.id);
  res.json({ success: true, data });
});
