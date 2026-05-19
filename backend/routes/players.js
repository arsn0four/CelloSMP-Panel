const express = require('express');
const { authenticate, requireRole } = require('../middleware/auth');
const router = express.Router();

router.use(authenticate);

router.get('/online', (req, res) => {
  const daemon = req.app.get('daemon');
  res.json(daemon.getPlayers());
});

router.post('/kick', requireRole('owner', 'admin', 'moderator'), (req, res) => {
  const { player, reason = 'Kicked by admin' } = req.body;
  if (!player) return res.status(400).json({ error: 'Player name required' });
  const daemon = req.app.get('daemon');
  daemon.sendCommand(`kick ${player} ${reason}`);
  // Remove from player list
  const players = daemon.getPlayers().filter(p => p.name !== player);
  daemon.setPlayers(players);
  const io = req.app.get('io');
  io.to('dashboard').emit('server:players', players);
  res.json({ message: `Kicked ${player}` });
});

router.post('/ban', requireRole('owner', 'admin', 'moderator'), (req, res) => {
  const { player, reason = 'Banned by admin' } = req.body;
  if (!player) return res.status(400).json({ error: 'Player name required' });
  const daemon = req.app.get('daemon');
  daemon.sendCommand(`ban ${player} ${reason}`);
  res.json({ message: `Banned ${player}` });
});

router.post('/op', requireRole('owner', 'admin'), (req, res) => {
  const { player } = req.body;
  if (!player) return res.status(400).json({ error: 'Player name required' });
  const daemon = req.app.get('daemon');
  daemon.sendCommand(`op ${player}`);
  res.json({ message: `Opped ${player}` });
});

router.post('/deop', requireRole('owner', 'admin'), (req, res) => {
  const { player } = req.body;
  const daemon = req.app.get('daemon');
  daemon.sendCommand(`deop ${player}`);
  res.json({ message: `De-opped ${player}` });
});

router.post('/teleport', requireRole('owner', 'admin', 'moderator'), (req, res) => {
  const { player, target } = req.body;
  const daemon = req.app.get('daemon');
  daemon.sendCommand(`tp ${player} ${target}`);
  res.json({ message: `Teleported ${player} to ${target}` });
});

router.post('/whitelist/add', requireRole('owner', 'admin'), (req, res) => {
  const { player } = req.body;
  const daemon = req.app.get('daemon');
  daemon.sendCommand(`whitelist add ${player}`);
  res.json({ message: `Added ${player} to whitelist` });
});

router.post('/whitelist/remove', requireRole('owner', 'admin'), (req, res) => {
  const { player } = req.body;
  const daemon = req.app.get('daemon');
  daemon.sendCommand(`whitelist remove ${player}`);
  res.json({ message: `Removed ${player} from whitelist` });
});

module.exports = router;
