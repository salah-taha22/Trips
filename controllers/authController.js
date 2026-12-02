const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { findByEmail } = require('./../models/userModel');
const { create } = require('./../models/userModel');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^01[0125][0-9]{8}$/; // رقم موبايل مصري

exports.signup = async (req, res, next) => {
    try {
        const { name, email, password, phone } = req.body;
        if (!name || !email || !phone || !password)
            return res.status(400).json({ message: 'All fields are required' });
        if (password.length < 8)
            return res.status(400).json({ message: 'Password must be at least 8 characters' });
        if (!EMAIL_REGEX.test(email))
            return res.status(400).json({ message: 'Invalid email format' });
        if (!PHONE_REGEX.test(phone))
            return res.status(400).json({ message: 'Invalid phone number format' });

        const hashed = await bcrypt.hash(password, 10);
        await create({ name, email, phone, password: hashed });
        res.status(201).json({ message: 'Account Created' });
    } catch (err) {
    if (err.number === 2627 || err.number === 2601) { // UNIQUE violation
      return res.status(409).json({ message: 'Email already registered' });
    }
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.login = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required' });
        }
        const user = await findByEmail(email);
        const isMatch = user && await bcrypt.compare(password, user.password);
        if (!isMatch)
            return res.status(401).json({ message: 'Invalid email or password' });
        const token = jwt.sign({ user_id: user.user_id, role: user.role}, process.env.JWT_SECRET, { expiresIn: '1d' });
        res.status(200).json({ message: 'Login successful', token });
    } catch (err) {
        res.status(500).json({ message: `There are error while logging in! Please try again later:${err}` });
    }
};