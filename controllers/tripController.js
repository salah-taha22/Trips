const Trip = require('../models/tripModel');

const isNonEmptyString = (v) => typeof v === 'string' && v.trim() !== '';

const parseId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

// بترجّع { error } أو { data } جاهزة للموديل
const validateTripBody = (body) => {
  const {
    title, description, start_date, end_date,
    meeting_point, capacity, price, images, places,
  } = body;

  if (!isNonEmptyString(title) || !isNonEmptyString(meeting_point)) {
    return { error: 'title and meeting_point are required' };
  }
  if (description != null && typeof description !== 'string') {
    return { error: 'description must be a string' };
  }
  const start = new Date(start_date);
  const end = new Date(end_date);
  if (isNaN(start) || isNaN(end)) {
    return { error: 'Invalid start_date or end_date' };
  }
  if (end <= start) {
    return { error: 'end_date must be after start_date' };
  }
  if (!Number.isInteger(capacity) || capacity <= 0) {
    return { error: 'capacity must be a positive integer' };
  }
  if (typeof price !== 'number' || price < 0) {
    return { error: 'price must be a number >= 0' };
  }
  for (const list of [images, places]) {
    if (list !== undefined && (!Array.isArray(list) || !list.every(isNonEmptyString))) {
      return { error: 'images and places must be arrays of non-empty strings' };
    }
  }

  return {
    data: {
      title: title.trim(),
      description,
      start_date: start,
      end_date: end,
      meeting_point: meeting_point.trim(),
      price,
      capacity,
      images: images?.map((i) => i.trim()),
      places: places?.map((p) => p.trim()),
    },
  };
};

exports.getTrips = async (req, res) => {
  try {
    const trips = await Trip.getAll();
    res.json(trips);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getTripById = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'Invalid trip id' });

  try {
    const trip = await Trip.getById(id);
    if (!trip) return res.status(404).json({ message: 'Trip not found' });
    res.json(trip);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.createTrip = async (req, res) => {
  const { error, data } = validateTripBody(req.body || {});
  if (error) return res.status(400).json({ message: error });

  try {
    const tripId = await Trip.create(data);
    res.status(201).json({ message: 'Trip created', trip_id: tripId });
  } catch (err) {
    if (err.number === 547) { // CHECK violation
      return res.status(400).json({ message: 'Invalid trip data' });
    }
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.updateTrip = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'Invalid trip id' });

  const { error, data } = validateTripBody(req.body || {});
  if (error) return res.status(400).json({ message: error });

  try {
    await Trip.update(id, data);
    res.json({ message: 'Trip updated' });
  } catch (err) {
    if (err.code === 'NOT_FOUND') {
      return res.status(404).json({ message: 'Trip not found' });
    }
    if (err.code === 'CAPACITY_TOO_LOW') {
      return res.status(409).json({ message: 'Capacity is lower than the number of booked seats' });
    }
    if (err.number === 547) {
      return res.status(400).json({ message: 'Invalid trip data' });
    }
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.deleteTrip = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'Invalid trip id' });

  try {
    const deleted = await Trip.remove(id);
    if (!deleted) return res.status(404).json({ message: 'Trip not found' });
    res.json({ message: 'Trip deleted' });
  } catch (err) {
    if (err.number === 547) { // Foreign Key: في حجوزات على الرحلة
      return res.status(409).json({ message: 'Cannot delete a trip that has bookings' });
    }
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};