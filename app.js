const express = require('express');
const app = express();
const morgan = require('morgan');
const helmet = require('helmet')
const cors = require('cors')
const usersRoute = require(`${__dirname}/routes/usersRoute`);
const tripRoute = require(`${__dirname}/routes/tripRoute`);
const bookingRoute = require(`${__dirname}/routes/bookingRoute`);
const errorHandler = require(`${__dirname}/middlware/errorHandler`);
app.use(express.json());
app.use(morgan('dev'));
app.use(helmet());
app.use(cors());
app.use('/api/v1/users', usersRoute);
app.use('/api/v1/trips', tripRoute);
app.use('/api/v1/booking', bookingRoute);
module.exports = app;