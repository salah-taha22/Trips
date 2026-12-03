const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const app = express();
const morgan = require('morgan');
const helmet = require('helmet');
const cors = require('cors');

const usersRoute = require(\`\${__dirname}/routes/usersRoute\`);
const tripRoute = require(\`\${__dirname}/routes/tripRoute\`);
const bookingRoute = require(\`\${__dirname}/routes/bookingRoute\`);
const webRoute = require(\`\${__dirname}/routes/webRoute\`);
const webAuth = require(\`\${__dirname}/middlware/webAuth\`);

app.set('view engine', 'pug');
app.set('views', path.join(__dirname, 'views'));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));
app.use(morgan('dev'));
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      styleSrc: ["'self'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      scriptSrc: ["'self'"],
    },
  },
}));
app.use(cors());
app.use(webAuth.optionalUser);

app.use('/', webRoute);
app.use('/api/v1/users', usersRoute);
app.use('/api/v1/trips', tripRoute);
app.use('/api/v1/booking', bookingRoute);

app.use((req, res) => {
  res.status(404).render('error', { title: 'Page not found', message: 'The page you are looking for does not exist.', user: req.user });
});

app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return next(err);
  res.status(500).render('error', { title: 'Something went wrong', message: 'Please try again later.', user: req.user });
});

module.exports = app;
