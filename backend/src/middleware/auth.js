const jwt = require('jsonwebtoken');
const Employee = require('../models/Employee');

async function protect(req, res, next) {
  try {
    let token;
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({ message: 'Not authorized, no token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await Employee.findOne({ _id: decoded.id, isDeleted: { $ne: true } });

    if (!user) {
      return res.status(401).json({ message: 'Not authorized, user no longer exists' });
    }

    if (user.status === 'INACTIVE') {
      return res.status(403).json({ message: 'Your account is inactive. Contact an administrator.' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Not authorized, token invalid or expired' });
  }
}

module.exports = { protect };
