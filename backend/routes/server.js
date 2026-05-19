const express = require('express');
const { authenticate, requireRole } = require('../middleware/auth');
const router = express.Router();

router.use(authenticate);

router.get('/status', (req, res) => {
  const daemon = req.app.get('daemon');
  res.json(daemon.getState());
});

router.post('/start', requireRole('owner', 'admin'), (req, res) => {
  const daemon = req.app.get('daemon');
  daemon.startServer();
  res.json({ message: 'Server starting' });
});

router.post('/stop', requireRole('owner', 'admin'), (req, res) => {
  const daemon = req.app.get('daemon');
  daemon.stopServer();
  res.json({ message: 'Server stopping' });
});

router.post('/restart', requireRole('owner', 'admin'), (req, res) => {
  const daemon = req.app.get('daemon');
  daemon.restartServer();
  res.json({ message: 'Server restarting' });
});

router.post('/kill', requireRole('owner'), (req, res) => {
  const daemon = req.app.get('daemon');
  daemon.killServer();
  res.json({ message: 'Server killed' });
});

router.post('/command', requireRole('owner', 'admin', 'developer'), (req, res) => {
  const { command } = req.body;
  if (!command) return res.status(400).json({ error: 'Command required' });
  const daemon = req.app.get('daemon');
  daemon.sendCommand(command);
  res.json({ message: 'Command sent' });
});

router.get('/logs', (req, res) => {
  const daemon = req.app.get('daemon');
  const lines = parseInt(req.query.lines) || 100;
  res.json(daemon.getLogs(lines));
});

module.exports = router;
