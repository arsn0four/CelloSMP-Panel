require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const { authenticateSocket, verifyToken } = require('./middleware/auth');
const { setupDaemon } = require('./daemon/daemon');
const authRoutes = require('./routes/auth');
const serverRoutes = require('./routes/server');
const filesRoutes = require('./routes/files');
const playersRoutes = require('./routes/players');
const pluginsRoutes = require('./routes/plugins');
const backupsRoutes = require('./routes/backups');
const botsRoutes = require('./routes/bots');
const schedulerRoutes = require('./routes/scheduler');

const app = express();
app.set('trust proxy', 1);
const httpServer = http.createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Security
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Rate limiting
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 200 });
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });
app.use('/api/', limiter);
app.use('/api/auth', authLimiter);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/server', serverRoutes);
app.use('/api/files', filesRoutes);
app.use('/api/players', playersRoutes);
app.use('/api/plugins', pluginsRoutes);
app.use('/api/backups', backupsRoutes);
app.use('/api/bots', botsRoutes);
app.use('/api/scheduler', schedulerRoutes);

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', version: '1.0.0' }));

// Public endpoint for homepage (no auth required)
app.get('/api/public/status', (req, res) => {
  const daemon = req.app.get('daemon');
  if (!daemon) return res.json({ status: 'unknown', players: [], tps: 20, cpu: 0, ram: { used: 0, max: 8, pct: 0 } });
  const state = daemon.getState();
  // Only expose safe public info
  res.json({
    status: state.status,
    players: (state.players || []).map(p => ({ name: p.name })),
    playerCount: (state.players || []).length,
    tps: state.tps,
    cpu: state.cpu,
    ram: state.ram,
    uptime: state.uptime,
    version: state.version,
    port: state.port
  });
});

// Socket.IO: allow unauthenticated connections for homepage, authenticated for panel
io.use((socket, next) => {
  const token = socket.handshake.auth?.token || socket.handshake.query?.token;
  if (!token) {
    // Unauthenticated: mark as guest for public data only
    socket.user = null;
    socket.isGuest = true;
    return next();
  }
  const decoded = verifyToken(token);
  if (!decoded) return next(new Error('Invalid token'));
  socket.user = decoded;
  socket.isGuest = false;
  next();
});

// Start daemon
const daemon = setupDaemon(io);

// Make daemon accessible to routes
app.set('daemon', daemon);
app.set('io', io);

// Socket.IO connection handler
io.on('connection', (socket) => {
  if (socket.isGuest) {
    console.log('[WS] Guest connected (homepage)');
    // Send current public state
    const state = daemon.getState();
    socket.emit('server:state', {
      status: state.status,
      players: (state.players || []).map(p => ({ name: p.name })),
      playerCount: (state.players || []).length,
      tps: state.tps,
      cpu: state.cpu,
      ram: state.ram,
      uptime: state.uptime,
      version: state.version,
      port: state.port
    });
    // Guest only gets public updates, no commands
    socket.join('public');
    socket.on('disconnect', () => console.log('[WS] Guest disconnected'));
    return;
  }

  console.log(`[WS] Client connected: ${socket.user?.username || 'unknown'} (${socket.user?.role})`);

  // Send current state immediately
  const state = daemon.getState();
  socket.emit('server:state', state);

  // Join rooms based on role
  socket.join('dashboard');

  socket.on('console:command', (cmd) => {
    if (!cmd || typeof cmd !== 'string') return;
    // Only owner/admin can send commands
    if (!['owner', 'admin'].includes(socket.user?.role)) return;
    const forbidden = ['rm -rf', 'shutdown', 'reboot', 'mkfs', 'dd if='];
    const isForbidden = forbidden.some(f => cmd.toLowerCase().includes(f));
    if (isForbidden) {
      socket.emit('console:line', {
        ts: new Date().toISOString(),
        type: 'error',
        text: '[PANEL] Forbidden command blocked for safety.'
      });
      return;
    }
    daemon.sendCommand(cmd);
  });

  socket.on('server:start', () => {
    if (['owner', 'admin'].includes(socket.user?.role)) daemon.startServer();
  });
  socket.on('server:stop', () => {
    if (['owner', 'admin'].includes(socket.user?.role)) daemon.stopServer();
  });
  socket.on('server:restart', () => {
    if (['owner', 'admin'].includes(socket.user?.role)) daemon.restartServer();
  });
  socket.on('server:kill', () => {
    if (socket.user?.role === 'owner') daemon.killServer();
  });

  socket.on('disconnect', () => {
    console.log(`[WS] Client disconnected: ${socket.user?.username || 'unknown'}`);
  });
});

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`\n╔════════════════════════════════╗`);
  console.log(`║   CelloSMP Panel Backend       ║`);
  console.log(`║   Running on port ${PORT}         ║`);
  console.log(`╚════════════════════════════════╝\n`);
});

module.exports = { app, io };
