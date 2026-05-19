const express = require('express');
const bcrypt = require('bcryptjs');
const { generateToken, users, authenticate, requireRole, verifyToken } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Username and password required' });

    const user = users.find(u => u.username.toLowerCase() === username.toLowerCase());
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    const token = generateToken(user);
    res.json({
      token,
      user: { id: user.id, username: user.username, role: user.role, email: user.email }
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/register
// - If no users exist: creates the first owner (bootstrap)
// - Otherwise: requires owner authentication to create users
router.post('/register', async (req, res) => {
  try {
    const { username, password, email, role = 'moderator' } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Username and password required' });
    if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });

    // If users already exist, require owner auth
    if (users.length > 0) {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Only the owner can create new users' });
      }
      const token = authHeader.slice(7);
      const decoded = verifyToken(token);
      if (!decoded || decoded.role !== 'owner') {
        return res.status(403).json({ error: 'Only the owner can create new users' });
      }
      const allowedRoles = ['owner', 'admin', 'moderator'];
      if (!allowedRoles.includes(role)) {
        return res.status(400).json({ error: 'Invalid role. Must be owner, admin, or moderator' });
      }
    }

    if (users.find(u => u.username.toLowerCase() === username.toLowerCase())) {
      return res.status(409).json({ error: 'Username already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const newUser = {
      id: String(Date.now()),
      username,
      email: email || '',
      passwordHash,
      role: users.length === 0 ? 'owner' : role
    };
    users.push(newUser);

    const newToken = generateToken(newUser);
    res.status(201).json({
      token: newToken,
      user: { id: newUser.id, username: newUser.username, role: newUser.role, email: newUser.email }
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/auth/users/:id (owner only)
router.delete('/users/:id', authenticate, requireRole('owner'), (req, res) => {
  const idx = users.findIndex(u => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'User not found' });
  if (users[idx].id === req.user.id) return res.status(400).json({ error: 'Cannot delete yourself' });
  users.splice(idx, 1);
  res.json({ message: 'User deleted' });
});

// GET /api/auth/me
router.get('/me', authenticate, (req, res) => {
  const user = users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ id: user.id, username: user.username, role: user.role, email: user.email });
});

// GET /api/auth/users (owner only)
router.get('/users', authenticate, requireRole('owner'), (req, res) => {
  res.json(users.map(u => ({ id: u.id, username: u.username, role: u.role, email: u.email })));
});

module.exports = router;
