const express = require('express');
const auth = require('./../middlware/auth');
const { createBooking, getMyBookings } = require('./../controllers/bookingController');

const router = express.Router();

router.post('/create', auth.verifyToken, auth.isUser, createBooking);
router.get('/my-bookings', auth.verifyToken, getMyBookings);

module.exports = router;