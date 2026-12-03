const jwt = require('jsonwebtoken');

exports.optionalUser = (req, res, next) => {
  const token = req.cookies && req.cookies.token;
  if (!token) return next();
  try { req.user = jwt.verify(token, process.env.JWT_SECRET); } catch (_) { res.clearCookie('token'); }
  next();
};

exports.protect = (req, res, next) => {
  const token = req.cookies && req.cookies.token;
  if (!token) return res.redirect('/login');
  try { req.user = jwt.verify(token, process.env.JWT_SECRET); next(); }
  catch (_) { res.clearCookie('token'); return res.redirect('/login'); }
};

exports.restrictTo = (role) => (req, res, next) => {
  if (!req.user || req.user.role !== role) return res.status(403).render('error', { title: 'Access denied', message: 'You do not have permission to view this page.', user: req.user });
  next();
};
