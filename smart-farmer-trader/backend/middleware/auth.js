// ============================================================
// middleware/auth.js - JWT Token Verification Middleware
// ============================================================

const jwt = require('jsonwebtoken');

// This middleware protects routes that require login
const authMiddleware = (req, res, next) => {
  try {
    // Get the token from the Authorization header
    // Format: "Bearer <token>"
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'No token provided. Please login.' });
    }

    // Extract just the token part
    const token = authHeader.split(' ')[1];

    // Verify the token using our secret key
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Attach user info to the request object so routes can use it
    req.user = decoded; // contains: { id, role, name }

    next(); // Continue to the route handler
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired token. Please login again.' });
  }
};

// Middleware to restrict access to specific roles
const roleMiddleware = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: `Access denied. Only ${roles.join('/')} can do this.` });
    }
    next();
  };
};

module.exports = { authMiddleware, roleMiddleware };
