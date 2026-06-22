const jwt = require('jsonwebtoken');
const { User } = require('../models/schemas');

const JWT_SECRET = process.env.JWT_SECRET || 'premium_english_learning_platform_secret_key_2026';

// Middleware to authenticate JWT token
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Access denied. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Fetch user from DB to ensure they still exist and status is up to date
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    // Check block expiry for student
    if (user.role === 'student' && user.status === 'blocked') {
      const now = new Date();
      if (user.blockExpiresAt && now > new Date(user.blockExpiresAt)) {
        // Auto-unblock student
        user.status = 'active';
        user.blockExpiresAt = null;
        await User.findByIdAndUpdate(user._id || user.id, {
          status: 'active',
          blockExpiresAt: null
        });
        console.log(`Auto-unblocked student ${user.username} (block expired)`);
      } else {
        // Still blocked
        return res.status(403).json({
          message: 'Account is temporarily blocked due to exam violations.',
          isBlocked: true,
          blockExpiresAt: user.blockExpiresAt
        });
      }
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(403).json({ message: 'Invalid or expired token.' });
  }
};

// Middleware to authorize roles (e.g. admin)
const authorizeRole = (roles = []) => {
  if (typeof roles === 'string') {
    roles = [roles];
  }

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized.' });
    }

    if (roles.length && !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Access forbidden. Insufficient permissions.' });
    }

    next();
  };
};

module.exports = {
  authenticateToken,
  authorizeRole,
  JWT_SECRET
};
