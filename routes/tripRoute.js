const express = require('express');
const auth = require('./../middlware/auth');
const {
    createTrip, getTrips, getTripById, updateTrip, deleteTrip,
} = require('../controllers/tripController');

const router = express.Router();


router.get('/', getTrips);
router.get('/:id', getTripById);
router.post('/', auth.verifyToken, auth.isAdmin, createTrip);
router.put('/:id', auth.verifyToken, auth.isAdmin, updateTrip);
router.delete('/:id', auth.verifyToken, auth.isAdmin, deleteTrip);
module.exports = router;