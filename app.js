const express = require('express');
const path = require('path');
const app = express();
const morgan = require('morgan');
const helmet = require('helmet');
const cors = require('cors');

const usersRoute = require(`${__dirname}/routes/usersRoute`);
const tripRoute = require(`${__dirname}/routes/tripRoute`);
const bookingRoute = require(`${__dirname}/routes/bookingRoute`);
const webRoute = require(`${__dirname}/routes/webRoute`);

app.set('view engine', 'pug');
app.set('views', path.join(__dirname, 'views'));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(morgan('dev'));
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      styleSrc: ["'self'"],
      scriptSrc: ["'self'"],
    },
  },
}));
app.use(cors());

app.use('/', webRoute);
app.use('/api/v1/users', usersRoute);
app.use('/api/v1/trips', tripRoute);
app.use('/api/v1/booking', bookingRoute);

module.exports = app;
