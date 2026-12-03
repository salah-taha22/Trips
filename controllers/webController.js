const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Trip = require('../models/tripModel');
const User = require('../models/userModel');
const Booking = require('../models/bookingModel');
const setTokenCookie = (res, token) => res.cookie('token', token, {
  httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 24 * 60 * 60 * 1000
});
exports.getHome = async (req, res, next) => {
  try { const trips = (await Trip.getAll()).slice(0, 3); res.render('home', { title: 'Discover your next trip', trips, user: req.user }); } catch (err) { next(err); }
};
exports.getTrips = async (req, res, next) => {
  try { const trips = await Trip.getAll(); res.render('trips', { title: 'Explore trips', trips, user: req.user }); } catch (err) { next(err); }
};
exports.getTrip = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).render('error', { title: 'Invalid trip', message: 'The trip id is invalid.', user: req.user });
    const trip = await Trip.getById(id);
    if (!trip) return res.status(404).render('error', { title: 'Trip not found', message: 'This trip may have been removed.', user: req.user });
    res.render('trip-detail', { title: trip.title, trip, user: req.user });
  } catch (err) { next(err); }
};
exports.getLogin = (req, res) => res.render('login', { title: 'Log in', user: req.user, error: null });
exports.getSignup = (req, res) => res.render('signup', { title: 'Create account', user: req.user, error: null });
exports.postLogin = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).render('login', { title: 'Log in', error: 'Enter your email and password.', user: req.user });
    const user = await User.findByEmail(email);
    if (!user || !(await bcrypt.compare(password, user.password))) return res.status(401).render('login', { title: 'Log in', error: 'Invalid email or password.', user: req.user });
    setTokenCookie(res, jwt.sign({ user_id: user.user_id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1d' }));
    res.redirect(user.role === 'admin' ? '/admin/trips/new' : '/trips');
  } catch (err) { next(err); }
};
exports.postSignup = async (req, res, next) => {
  try {
    const { name, email, phone, password } = req.body;
    if (!name || !email || !phone || !password || password.length < 8 || !/^01[0125][0-9]{8}$/.test(phone)) return res.status(400).render('signup', { title: 'Create account', error: 'Check your details. Use a valid Egyptian mobile number and a password of at least 8 characters.', user: req.user });
    await User.create({ name: name.trim(), email, phone, password: await bcrypt.hash(password, 10) });
    const user = await User.findByEmail(email);
    setTokenCookie(res, jwt.sign({ user_id: user.user_id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1d' }));
    res.redirect('/trips');
  } catch (err) {
    if (err.number === 2627 || err.number === 2601) return res.status(409).render('signup', { title: 'Create account', error: 'This email is already registered.', user: req.user });
    next(err);
  }
};
exports.logout = (req, res) => { res.clearCookie('token', { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' }); res.redirect('/'); };
exports.getMyBookings = async (req, res, next) => {
  try { const bookings = await Booking.getByUser(req.user.user_id); res.render('bookings', { title: 'My bookings', bookings, user: req.user }); } catch (err) { next(err); }
};
exports.bookTrip = async (req, res, next) => {
  try {
    const tripId = Number(req.params.id), people = Number(req.body.number_of_people);
    if (!Number.isInteger(tripId) || tripId < 1 || !Number.isInteger(people) || people < 1) return res.redirect('/trips');
    await Booking.create(req.user.user_id, tripId, people);
    res.redirect('/my-bookings');
  } catch (err) {
    if (err.code === 'NOT_FOUND' || err.code === 'NOT_ENOUGH_SEATS') {
      const trip = await Trip.getById(Number(req.params.id));
      return res.status(409).render('trip-detail', { title: trip ? trip.title : 'Trip', trip, user: req.user, error: err.code === 'NOT_ENOUGH_SEATS' ? 'Not enough seats are available.' : 'This trip no longer exists.' });
    }
    next(err);
  }
};
exports.getNewTrip = (req, res) => res.render('admin-new-trip', { title: 'Add a trip', user: req.user, error: null });
exports.createTrip = async (req, res, next) => {
  try {
    const { title, description, start_date, end_date, meeting_point, price, capacity, images, places } = req.body;
    const start = new Date(start_date), end = new Date(end_date);
    const data = {
      title, description, start_date: start, end_date: end, meeting_point, price: Number(price), capacity: Number(capacity),
      images: (images || '').split('\n').map(x => x.trim()).filter(Boolean),
      places: (places || '').split('\n').map(x => x.trim()).filter(Boolean)
    };
    if (!title || !meeting_point || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start || !Number.isFinite(data.price) || data.price < 0 || !Number.isInteger(data.capacity) || data.capacity < 1) {
      return res.status(400).render('admin-new-trip', { title: 'Add a trip', user: req.user, error: 'Please complete all required fields with valid values. End date must be after start date.' });
    }
    await Trip.create(data);
    res.redirect('/trips');
  } catch (err) { next(err); }
};
