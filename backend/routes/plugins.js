const express = require('express');
const path = require('path');
const fs = require('fs-extra');
const multer = require('multer');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();
const SERVER_DIR = process.env.MC_SERVER_DIR || path.join(process.cwd(), 'demo-server');
const PLUGINS_DIR = path.join(SERVER_DIR, 'plugins');

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      fs.ensureDirSync(PLUGINS_DIR);
      cb(null, PLUGINS_DIR);
    },
    filename: (req, file, cb) => cb(null, file.originalname)
  }),
  fileFilter: (req, file, cb) => {
    if (!file.originalname.endsWith('.jar')) return cb(new Error('Only .jar files allowed'));
    cb(null, true);
  },
  limits: { fileSize: 50 * 1024 * 1024 }
});

// Demo plugins list
const demoPlugins = [
  { name: 'EssentialsX', version: '2.21.0', file: 'EssentialsX-2.21.0.jar', enabled: true, authors: ['EssentialsX Team'], description: 'Essential commands for Minecraft servers' },
  { name: 'LuckPerms', version: '5.4.98', file: 'LuckPerms-5.4.98.jar', enabled: true, authors: ['Luck'], description: 'Permissions management system' },
  { name: 'WorldEdit', version: '7.3.1', file: 'WorldEdit-7.3.1.jar', enabled: true, authors: ['sk89q', 'EngineHub'], description: 'In-game world editing' },
  { name: 'Vault', version: '1.7.3', file: 'Vault-1.7.3.jar', enabled: true, authors: ['MilkBowl'], description: 'Economy & permissions API' },
];

router.use(authenticate);

router.get('/', (req, res) => {
  if (!fs.existsSync(PLUGINS_DIR)) return res.json(demoPlugins);
  const files = fs.readdirSync(PLUGINS_DIR).filter(f => f.endsWith('.jar'));
  const plugins = files.map(file => ({
    name: file.replace(/-[\d.]+\.jar$/, '').replace(/-/g, ' '),
    version: (file.match(/-(\d[\d.]+)\.jar$/) || ['', 'unknown'])[1],
    file,
    enabled: !file.startsWith('_disabled_'),
    authors: [],
    description: ''
  }));
  res.json(plugins);
});

router.post('/upload', requireRole('owner', 'admin', 'developer'), upload.single('plugin'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  res.json({ message: `Plugin ${req.file.originalname} uploaded. Restart server to enable.`, file: req.file.originalname });
});

router.delete('/:filename', requireRole('owner', 'admin'), (req, res) => {
  try {
    const file = path.basename(req.params.filename);
    const fp = path.join(PLUGINS_DIR, file);
    if (fs.existsSync(fp)) fs.removeSync(fp);
    res.json({ message: `Plugin ${file} deleted` });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
