const express = require('express');
const path = require('path');
const fs = require('fs-extra');
const archiver = require('archiver');
const { authenticate, requireRole } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();
const SERVER_DIR = process.env.MC_SERVER_DIR || path.join(process.cwd(), 'demo-server');
const BACKUP_DIR = process.env.BACKUP_DIR || path.join(process.cwd(), 'backups');

// In-memory backup registry (use DB in prod)
const backups = [
  { id: 'b1', name: 'pre-update-backup', size: 524288000, created: new Date('2024-01-15T10:00:00').toISOString(), type: 'manual', status: 'complete' },
  { id: 'b2', name: 'auto-daily-2024-01-15', size: 312456789, created: new Date('2024-01-15T06:00:00').toISOString(), type: 'scheduled', status: 'complete' },
  { id: 'b3', name: 'auto-daily-2024-01-14', size: 298765432, created: new Date('2024-01-14T06:00:00').toISOString(), type: 'scheduled', status: 'complete' },
  { id: 'b4', name: 'auto-daily-2024-01-13', size: 287654321, created: new Date('2024-01-13T06:00:00').toISOString(), type: 'scheduled', status: 'complete' },
];

router.use(authenticate);

router.get('/', (req, res) => {
  res.json(backups);
});

router.post('/create', requireRole('owner', 'admin'), async (req, res) => {
  const { name } = req.body;
  const backupName = name || `manual-${new Date().toISOString().slice(0, 10)}-${Date.now()}`;
  const backupId = uuidv4();

  const backup = {
    id: backupId,
    name: backupName,
    size: 0,
    created: new Date().toISOString(),
    type: 'manual',
    status: 'running'
  };
  backups.unshift(backup);
  res.json({ message: 'Backup started', backup });

  // Async backup
  fs.ensureDirSync(BACKUP_DIR);
  const outputPath = path.join(BACKUP_DIR, `${backupName}.tar.gz`);

  if (!fs.existsSync(SERVER_DIR)) {
    // Demo mode
    setTimeout(() => {
      backup.status = 'complete';
      backup.size = Math.floor(Math.random() * 400000000 + 200000000);
    }, 2000);
    return;
  }

  const output = fs.createWriteStream(outputPath);
  const archive = archiver('tar', { gzip: true, gzipOptions: { level: 6 } });

  output.on('close', () => {
    backup.size = archive.pointer();
    backup.status = 'complete';
  });

  archive.on('error', (err) => {
    backup.status = 'failed';
    console.error('[Backup] Error:', err);
  });

  archive.pipe(output);
  archive.directory(SERVER_DIR, false);
  archive.finalize();
});

router.delete('/:id', requireRole('owner', 'admin'), (req, res) => {
  const idx = backups.findIndex(b => b.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Backup not found' });
  const [backup] = backups.splice(idx, 1);
  const filePath = path.join(BACKUP_DIR, `${backup.name}.tar.gz`);
  if (fs.existsSync(filePath)) fs.removeSync(filePath);
  res.json({ message: 'Backup deleted' });
});

module.exports = router;
