const Booking = require('../models/bookingModel');

const isPositiveInt = (v) => Number.isInteger(v) && v > 0;

exports.createBooking = async (req, res) => {
  const { trip_id, number_of_people } = req.body || {};

  if (!isPositiveInt(trip_id) || !isPositiveInt(number_of_people)) {
    return res.status(400).json({
      message: 'trip_id and number_of_people must be positive integers',
    });
  }

  try {
    const booking = await Booking.create(req.user.user_id, trip_id, number_of_people);
    res.status(201).json({ message: 'Booking confirmed', booking });
  } catch (err) {
    if (err.code === 'NOT_FOUND') {
      return res.status(404).json({ message: 'Trip not found' });
    }
    if (err.code === 'NOT_ENOUGH_SEATS') {
      return res.status(409).json({ message: 'Not enough available seats' });
    }
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.getByUser(req.user.user_id);
    res.json(bookings);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};