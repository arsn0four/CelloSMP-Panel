const express = require('express');
const path = require('path');
const fs = require('fs-extra');
const multer = require('multer');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();
const SERVER_DIR = process.env.MC_SERVER_DIR || path.join(process.cwd(), 'demo-server');

// Prevent path traversal
function safePath(base, userPath) {
  const resolved = path.resolve(base, userPath || '');
  if (!resolved.startsWith(path.resolve(base))) throw new Error('Path traversal detected');
  return resolved;
}

// Multer storage
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const dir = safePath(SERVER_DIR, req.query.path || '');
      fs.ensureDirSync(dir);
      cb(null, dir);
    },
    filename: (req, file, cb) => cb(null, file.originalname)
  }),
  limits: { fileSize: 100 * 1024 * 1024 } // 100MB
});

router.use(authenticate);

// GET /api/files/list?path=plugins
router.get('/list', (req, res) => {
  try {
    const dir = safePath(SERVER_DIR, req.query.path || '');
    if (!fs.existsSync(dir)) {
      // Demo mode — return fake structure
      const demoFiles = {
        '': [
          { name: 'server.jar', type: 'file', size: 45678901, modified: new Date('2024-01-15').toISOString() },
          { name: 'server.properties', type: 'file', size: 1024, modified: new Date('2024-01-10').toISOString() },
          { name: 'plugins', type: 'dir', size: 0, modified: new Date('2024-01-14').toISOString() },
          { name: 'world', type: 'dir', size: 0, modified: new Date('2024-01-16').toISOString() },
          { name: 'logs', type: 'dir', size: 0, modified: new Date('2024-01-16').toISOString() },
          { name: 'config', type: 'dir', size: 0, modified: new Date('2024-01-12').toISOString() },
          { name: 'eula.txt', type: 'file', size: 128, modified: new Date('2024-01-01').toISOString() },
          { name: 'paper.yml', type: 'file', size: 8192, modified: new Date('2024-01-10').toISOString() },
        ],
        'plugins': [
          { name: 'EssentialsX-2.21.0.jar', type: 'file', size: 2456789, modified: new Date('2024-01-05').toISOString() },
          { name: 'LuckPerms-5.4.98.jar', type: 'file', size: 3145728, modified: new Date('2024-01-05').toISOString() },
          { name: 'WorldEdit-7.3.1.jar', type: 'file', size: 5242880, modified: new Date('2024-01-05').toISOString() },
          { name: 'Vault-1.7.3.jar', type: 'file', size: 102400, modified: new Date('2024-01-05').toISOString() },
          { name: 'EssentialsX', type: 'dir', size: 0, modified: new Date('2024-01-05').toISOString() },
          { name: 'LuckPerms', type: 'dir', size: 0, modified: new Date('2024-01-05').toISOString() },
        ],
        'logs': [
          { name: 'latest.log', type: 'file', size: 524288, modified: new Date().toISOString() },
          { name: '2024-01-15-1.log.gz', type: 'file', size: 65536, modified: new Date('2024-01-15').toISOString() },
          { name: '2024-01-14-1.log.gz', type: 'file', size: 71680, modified: new Date('2024-01-14').toISOString() },
        ]
      };
      const key = (req.query.path || '').replace(/^\//, '');
      return res.json(demoFiles[key] || []);
    }

    const entries = fs.readdirSync(dir);
    const files = entries.map(name => {
      const fullPath = path.join(dir, name);
      const stat = fs.statSync(fullPath);
      return {
        name,
        type: stat.isDirectory() ? 'dir' : 'file',
        size: stat.size,
        modified: stat.mtime.toISOString()
      };
    });
    res.json(files);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/files/read?path=server.properties
router.get('/read', requireRole('owner', 'admin', 'developer'), (req, res) => {
  try {
    const filePath = safePath(SERVER_DIR, req.query.path);
    const ext = path.extname(filePath);
    const textExts = ['.yml', '.yaml', '.json', '.properties', '.txt', '.log', '.cfg', '.conf', '.toml', '.sh'];

    if (!textExts.includes(ext)) return res.status(400).json({ error: 'Binary files cannot be edited' });
    if (!fs.existsSync(filePath)) {
      // Demo content
      const demos = {
        'server.properties': `server-port=${process.env.MC_PORT || 25565}\nmotd=\\u00A76CelloSMP \\u00A7r- Survival Server\nmax-players=20\ndifficulty=normal\ngamemode=survival\npvp=true\nwhitelist=false\nonline-mode=true\nview-distance=10\nsimulation-distance=10\nspawn-protection=16`,
        'paper.yml': `# Paper Global Config\nverbose: false\nconfig-version: 28\ntimings:\n  enabled: true\n  verbose: true\n  server-name: CelloSMP`,
        'eula.txt': `#By changing the setting below to TRUE you are indicating your agreement to our EULA.\neula=true`
      };
      const key = path.basename(filePath);
      return res.json({ content: demos[key] || '# File not found in demo mode\n# Deploy to a real server to edit files.', path: req.query.path });
    }

    const content = fs.readFileSync(filePath, 'utf-8');
    res.json({ content, path: req.query.path });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/files/write
router.post('/write', requireRole('owner', 'admin', 'developer'), (req, res) => {
  try {
    const { filePath: fp, content } = req.body;
    const filePath = safePath(SERVER_DIR, fp);
    fs.ensureDirSync(path.dirname(filePath));
    fs.writeFileSync(filePath, content, 'utf-8');
    res.json({ message: 'File saved successfully' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/files/delete
router.delete('/delete', requireRole('owner', 'admin'), (req, res) => {
  try {
    const filePath = safePath(SERVER_DIR, req.query.path);
    fs.removeSync(filePath);
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/files/mkdir
router.post('/mkdir', requireRole('owner', 'admin', 'developer'), (req, res) => {
  try {
    const dirPath = safePath(SERVER_DIR, req.body.path);
    fs.ensureDirSync(dirPath);
    res.json({ message: 'Directory created' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/files/upload
router.post('/upload', requireRole('owner', 'admin', 'developer'), upload.array('files', 20), (req, res) => {
  res.json({ message: `${req.files.length} file(s) uploaded`, files: req.files.map(f => f.filename) });
});

module.exports = router;
