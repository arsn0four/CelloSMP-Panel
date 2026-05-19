const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'cellosmp_secret';

// In-memory user store (replace with DB like PostgreSQL/SQLite in prod)
const users = [
  {
    id: '1',
    username: process.env.ADMIN_USERNAME || 'admin',
    // bcrypt hash of 'changeme123' — replace via /api/auth/register on first run
    passwordHash: '$2a$10$n4WD2dW3pwIvC48/XBHCFehu2.zO7vqWFZIfBzDXaDy7dLHPfVHAW',
    role: 'owner',
    email: 'admin@cellosmp.local'
  }
];

function generateToken(user) {
  return jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
}

function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

function authenticate(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }
  const token = auth.slice(7);
  const decoded = verifyToken(token);
  if (!decoded) return res.status(401).json({ error: 'Invalid or expired token' });
  req.user = decoded;
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
}

function authenticateSocket(socket, next) {
  const token = socket.handshake.auth?.token || socket.handshake.query?.token;
  if (!token) return next(new Error('No token'));
  const decoded = verifyToken(token);
  if (!decoded) return next(new Error('Invalid token'));
  socket.user = decoded;
  next();
}

module.exports = { authenticate, requireRole, authenticateSocket, generateToken, verifyToken, users };
