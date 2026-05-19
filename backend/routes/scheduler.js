const express = require('express');
const cron = require('node-cron');
const { authenticate, requireRole } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

// In-memory schedule registry
const schedules = [
  { id: 's1', name: 'Daily Restart', cron: '0 6 * * *', action: 'restart', enabled: true, lastRun: null, nextRun: '06:00 tomorrow' },
  { id: 's2', name: 'Hourly Backup', cron: '0 * * * *', action: 'backup', enabled: true, lastRun: new Date(Date.now() - 3600000).toISOString(), nextRun: 'in ~1 hour' },
  { id: 's3', name: 'Server Announce', cron: '*/30 * * * *', action: 'command', command: 'say Server has been running for another 30 minutes!', enabled: false, lastRun: null, nextRun: null },
];

const cronJobs = {};

function startSchedule(schedule, daemon) {
  if (!cron.validate(schedule.cron)) return false;
  if (cronJobs[schedule.id]) cronJobs[schedule.id].stop();

  cronJobs[schedule.id] = cron.schedule(schedule.cron, () => {
    schedule.lastRun = new Date().toISOString();
    console.log(`[Scheduler] Running: ${schedule.name}`);
    switch (schedule.action) {
      case 'restart': daemon?.restartServer(); break;
      case 'stop': daemon?.stopServer(); break;
      case 'backup': /* trigger backup */ break;
      case 'command': daemon?.sendCommand(schedule.command || ''); break;
    }
  });

  return true;
}

router.use(authenticate);

router.get('/', (req, res) => res.json(schedules));

router.post('/', requireRole('owner', 'admin'), (req, res) => {
  const { name, cron: cronExpr, action, command, enabled = true } = req.body;
  if (!name || !cronExpr || !action) return res.status(400).json({ error: 'name, cron, action required' });
  if (!cron.validate(cronExpr)) return res.status(400).json({ error: 'Invalid cron expression' });

  const schedule = { id: uuidv4(), name, cron: cronExpr, action, command: command || '', enabled, lastRun: null, nextRun: null };
  schedules.push(schedule);

  if (enabled) startSchedule(schedule, req.app.get('daemon'));
  res.status(201).json(schedule);
});

router.patch('/:id/toggle', requireRole('owner', 'admin'), (req, res) => {
  const schedule = schedules.find(s => s.id === req.params.id);
  if (!schedule) return res.status(404).json({ error: 'Schedule not found' });

  schedule.enabled = !schedule.enabled;
  if (schedule.enabled) {
    startSchedule(schedule, req.app.get('daemon'));
  } else {
    if (cronJobs[schedule.id]) { cronJobs[schedule.id].stop(); delete cronJobs[schedule.id]; }
  }
  res.json(schedule);
});

router.delete('/:id', requireRole('owner', 'admin'), (req, res) => {
  const idx = schedules.findIndex(s => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  if (cronJobs[schedules[idx].id]) { cronJobs[schedules[idx].id].stop(); delete cronJobs[schedules[idx].id]; }
  schedules.splice(idx, 1);
  res.json({ message: 'Schedule deleted' });
});

module.exports = router;
