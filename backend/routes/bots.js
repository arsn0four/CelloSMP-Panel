const express = require('express');
const path = require('path');
const fs = require('fs-extra');
const { spawn } = require('child_process');
const { authenticate, requireRole } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();
const BOTS_DIR = process.env.BOTS_DIR || path.join(process.cwd(), 'bots');

// In-memory bot registry
const bots = [
  { id: 'bot1', name: 'CelloBot_Farmer', script: 'farmer.js', status: 'running', pid: null, logs: [], description: 'Automated wheat farm bot', autoReconnect: true },
  { id: 'bot2', name: 'CelloBot_Guard', script: 'guard.js', status: 'idle', pid: null, logs: [], description: 'Base protection guard bot', autoReconnect: false },
  { id: 'bot3', name: 'CelloBot_Logger', script: 'logger.js', status: 'crashed', pid: null, logs: ['[ERROR] Connection refused: server offline'], description: 'Chat logger and analytics bot', autoReconnect: true },
];

const botProcesses = {};

router.use(authenticate);

router.get('/', (req, res) => {
  res.json(bots.map(b => ({ ...b, logs: b.logs.slice(-20) })));
});

router.get('/:id/logs', (req, res) => {
  const bot = bots.find(b => b.id === req.params.id);
  if (!bot) return res.status(404).json({ error: 'Bot not found' });
  res.json(bot.logs);
});

router.post('/', requireRole('owner', 'admin', 'developer'), (req, res) => {
  const { name, script, description, autoReconnect = false } = req.body;
  if (!name || !script) return res.status(400).json({ error: 'Name and script required' });
  const bot = { id: uuidv4(), name, script, status: 'idle', pid: null, logs: [], description: description || '', autoReconnect };
  bots.push(bot);
  res.status(201).json(bot);
});

router.post('/:id/start', requireRole('owner', 'admin', 'developer'), (req, res) => {
  const bot = bots.find(b => b.id === req.params.id);
  if (!bot) return res.status(404).json({ error: 'Bot not found' });
  if (bot.status === 'running') return res.status(400).json({ error: 'Bot already running' });

  const scriptPath = path.join(BOTS_DIR, bot.script);

  if (fs.existsSync(scriptPath)) {
    const proc = spawn('node', [scriptPath], { cwd: BOTS_DIR });
    botProcesses[bot.id] = proc;
    bot.pid = proc.pid;
    bot.status = 'running';

    proc.stdout.on('data', d => {
      const line = d.toString().trim();
      bot.logs.push(`[${new Date().toLocaleTimeString()}] ${line}`);
      if (bot.logs.length > 200) bot.logs.shift();
    });

    proc.stderr.on('data', d => {
      const line = d.toString().trim();
      bot.logs.push(`[ERROR] ${line}`);
    });

    proc.on('exit', (code) => {
      bot.status = code === 0 ? 'idle' : 'crashed';
      bot.pid = null;
      delete botProcesses[bot.id];
      if (bot.autoReconnect && code !== 0) {
        setTimeout(() => startBot(bot), 5000);
      }
    });
  } else {
    // Demo mode
    bot.status = 'running';
    bot.logs.push(`[${new Date().toLocaleTimeString()}] Bot started (demo mode)`);
    bot.logs.push(`[${new Date().toLocaleTimeString()}] Connected to server`);
    bot.logs.push(`[${new Date().toLocaleTimeString()}] Starting task loop...`);
  }

  res.json({ message: `Bot ${bot.name} started`, bot });
});

router.post('/:id/stop', requireRole('owner', 'admin', 'developer'), (req, res) => {
  const bot = bots.find(b => b.id === req.params.id);
  if (!bot) return res.status(404).json({ error: 'Bot not found' });

  if (botProcesses[bot.id]) {
    botProcesses[bot.id].kill();
    delete botProcesses[bot.id];
  }
  bot.status = 'idle';
  bot.pid = null;
  bot.logs.push(`[${new Date().toLocaleTimeString()}] Bot stopped by admin`);
  res.json({ message: `Bot ${bot.name} stopped` });
});

router.post('/:id/restart', requireRole('owner', 'admin', 'developer'), (req, res) => {
  const bot = bots.find(b => b.id === req.params.id);
  if (!bot) return res.status(404).json({ error: 'Bot not found' });
  if (botProcesses[bot.id]) {
    botProcesses[bot.id].kill();
    delete botProcesses[bot.id];
  }
  bot.status = 'idle';
  bot.logs.push(`[${new Date().toLocaleTimeString()}] Bot restarting...`);
  res.json({ message: `Bot ${bot.name} restarting` });
});

router.delete('/:id', requireRole('owner', 'admin'), (req, res) => {
  const idx = bots.findIndex(b => b.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Bot not found' });
  if (botProcesses[bots[idx].id]) botProcesses[bots[idx].id].kill();
  bots.splice(idx, 1);
  res.json({ message: 'Bot deleted' });
});

module.exports = router;
