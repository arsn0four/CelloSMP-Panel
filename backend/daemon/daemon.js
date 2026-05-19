const { spawn } = require('child_process');
const pidusage = require('pidusage');
const si = require('systeminformation');
const path = require('path');
const fs = require('fs-extra');

const SERVER_DIR = process.env.MC_SERVER_DIR || path.join(process.cwd(), 'demo-server');
const SERVER_JAR = process.env.MC_SERVER_JAR || 'server.jar';
const JAVA_ARGS = (process.env.MC_JAVA_ARGS || '-Xmx2G -Xms512M').split(' ');

// ANSI color → CSS class map for console output
function parseAnsi(line) {
  let type = 'default';
  if (/\[ERROR\]|\[SEVERE\]/i.test(line)) type = 'error';
  else if (/\[WARN\]/i.test(line)) type = 'warn';
  else if (/joined the game/i.test(line)) type = 'join';
  else if (/left the game/i.test(line)) type = 'leave';
  else if (/\[INFO\]/i.test(line)) type = 'info';
  // Strip ANSI escape codes
  const clean = line.replace(/\x1B\[[0-9;]*[mGKHF]/g, '').trim();
  return { type, text: clean };
}

// Simulated state for demo (replace with real process in production)
let demoState = {
  status: 'online',
  pid: null,
  uptime: Date.now() - 1000 * 60 * 134,
  players: [
    { name: 'Cello_Dev', uuid: 'a1b2c3', ping: 12, op: true, playtime: 7980 },
    { name: 'xXNight_OwlXx', uuid: 'd4e5f6', ping: 84, op: false, playtime: 2580 },
    { name: 'StarFish99', uuid: 'g7h8i9', ping: 201, op: false, playtime: 300 }
  ],
  tps: 19.98,
  mspt: 2.1,
  ram: { used: 4.1, max: 8, pct: 51 },
  cpu: 23,
  disk: { used: 38, total: 100, pct: 38 },
  version: 'Paper 1.21.4 #142',
  java: 'OpenJDK 21',
  port: parseInt(process.env.MC_PORT) || 25565
};

const logBuffer = [];
const MAX_LOG = 500;

function addLog(type, text) {
  const entry = { ts: new Date().toISOString(), type, text };
  logBuffer.push(entry);
  if (logBuffer.length > MAX_LOG) logBuffer.shift();
  return entry;
}

// Seed initial logs
const seedLogs = [
  ['info',    '[12:41:03] [Server thread/INFO]: Starting minecraft server version 1.21.4'],
  ['info',    '[12:41:03] [Server thread/INFO]: Loading properties'],
  ['info',    '[12:41:04] [Server thread/INFO]: This server is running Paper version git-Paper-142'],
  ['info',    '[12:41:05] [Server thread/INFO]: Preparing level "world"'],
  ['info',    '[12:41:06] [Server thread/INFO]: Preparing spawn area: 100%'],
  ['info',    '[12:41:07] [Server thread/INFO]: Done (4.213s)! For help, type "help"'],
  ['join',    '[12:41:07] [Server thread/INFO]: Cello_Dev[/127.0.0.1:51234] logged in'],
  ['join',    '[12:41:07] [Server thread/INFO]: Cello_Dev joined the game'],
  ['info',    '[12:42:01] [Server thread/INFO]: Saving and pausing game...'],
  ['info',    '[12:43:00] [Autosave/INFO]: Autosave started'],
  ['info',    '[12:43:02] [Autosave/INFO]: Autosave complete (312ms)'],
  ['join',    '[12:43:18] [Server thread/INFO]: xXNight_OwlXx joined the game'],
  ['join',    '[12:44:11] [Server thread/INFO]: StarFish99 joined the game'],
  ['warn',    '[12:44:22] [Server thread/WARN]: Can\'t keep up! Is the server overloaded?'],
  ['info',    '[12:45:00] [Server thread/INFO]: TPS stabilized at 19.98'],
];
seedLogs.forEach(([type, text]) => addLog(type, text));

function setupDaemon(io) {
  let mcProcess = null;
  let statsInterval = null;
  let logInterval = null;

  // Simulated auto-log stream (demo mode)
  const autoLogs = [
    ['info',  '[Server thread/INFO]: Chunk generation complete'],
    ['info',  '[Server thread/INFO]: Player advancement: Cello_Dev - Iron Man'],
    ['warn',  '[Server thread/WARN]: High entity count in chunk 14,-3 (132 entities)'],
    ['info',  '[Server thread/INFO]: Autosave started'],
    ['info',  '[Server thread/INFO]: Autosave complete in 281ms'],
    ['info',  '[Server thread/INFO]: EssentialsX: /home processed for Cello_Dev'],
    ['info',  '[Server thread/INFO]: Paper anti-xray processing...'],
    ['warn',  '[Server thread/WARN]: Plugin LuckPerms took 45ms to handle PlayerJoinEvent'],
    ['info',  '[Server thread/INFO]: GC overhead nominal'],
    ['info',  '[Server thread/INFO]: Flushing chunks to disk...'],
  ];
  let autoLogIdx = 0;

  function emitLog(entry) {
    io.to('dashboard').emit('console:line', entry);
  }

  function startStatsInterval() {
    if (statsInterval) clearInterval(statsInterval);
    statsInterval = setInterval(() => {
      // Simulate realistic fluctuations
      demoState.cpu = Math.max(5, Math.min(85, demoState.cpu + (Math.random() - 0.47) * 5));
      demoState.ram.used = Math.max(1.5, Math.min(7.6, demoState.ram.used + (Math.random() - 0.5) * 0.12));
      demoState.ram.pct = Math.round((demoState.ram.used / demoState.ram.max) * 100);
      demoState.tps = Math.max(16, Math.min(20, demoState.tps + (Math.random() - 0.47) * 0.07));
      demoState.mspt = parseFloat(((20 - demoState.tps) * 2.5 + 1.2 + Math.random() * 0.5).toFixed(1));

      io.to('dashboard').emit('server:stats', {
        cpu: Math.round(demoState.cpu),
        ram: demoState.ram,
        tps: parseFloat(demoState.tps.toFixed(2)),
        mspt: demoState.mspt,
        players: demoState.players.length,
        status: demoState.status,
        uptime: Date.now() - demoState.uptime
      });
    }, 1000);
  }

  function startLogInterval() {
    if (logInterval) clearInterval(logInterval);
    logInterval = setInterval(() => {
      if (demoState.status !== 'online') return;
      const [type, text] = autoLogs[autoLogIdx % autoLogs.length];
      autoLogIdx++;
      const ts = new Date().toISOString();
      const entry = addLog(type, `[${new Date().toLocaleTimeString()}] ${text}`);
      emitLog(entry);
    }, 4500);
  }

  // ─── Real Server Control ─────────────────────────────────────────
  // In production with a real Minecraft server, use these:

  function startServer() {
    if (demoState.status === 'online') {
      const entry = addLog('warn', '[PANEL] Server is already running.');
      emitLog(entry);
      return;
    }

    demoState.status = 'starting';
    io.to('dashboard').emit('server:status', 'starting');

    const startMsg = addLog('info', '[PANEL] Starting Minecraft server...');
    emitLog(startMsg);

    // Check if real server jar exists
    const jarPath = path.join(SERVER_DIR, SERVER_JAR);
    if (fs.existsSync(jarPath)) {
      // Real server mode
      mcProcess = spawn('java', [...JAVA_ARGS, '-jar', SERVER_JAR, '--nogui'], {
        cwd: SERVER_DIR,
        stdio: ['pipe', 'pipe', 'pipe']
      });

      mcProcess.stdout.on('data', (data) => {
        const lines = data.toString().split('\n').filter(l => l.trim());
        lines.forEach(line => {
          const { type, text } = parseAnsi(line);
          const entry = addLog(type, text);
          emitLog(entry);
          if (/Done \(/.test(line)) {
            demoState.status = 'online';
            demoState.uptime = Date.now();
            io.to('dashboard').emit('server:status', 'online');
          }
        });
      });

      mcProcess.stderr.on('data', (data) => {
        const lines = data.toString().split('\n').filter(l => l.trim());
        lines.forEach(line => {
          const entry = addLog('error', line.trim());
          emitLog(entry);
        });
      });

      mcProcess.on('exit', (code) => {
        demoState.status = 'offline';
        demoState.players = [];
        mcProcess = null;
        const entry = addLog('warn', `[PANEL] Server process exited with code ${code}`);
        emitLog(entry);
        io.to('dashboard').emit('server:status', 'offline');
      });
    } else {
      // Demo mode — simulate startup sequence
      setTimeout(() => {
        const logs = [
          ['info', '[Server thread/INFO]: Starting minecraft server version 1.21.4'],
          ['info', '[Server thread/INFO]: Loading properties'],
          ['info', '[Server thread/INFO]: This server is running Paper 1.21.4'],
          ['info', '[Server thread/INFO]: Preparing level "world"'],
          ['info', '[Server thread/INFO]: Preparing spawn area: 100%'],
          ['info', '[Server thread/INFO]: Done (3.842s)! For help, type "help"'],
        ];
        let delay = 0;
        logs.forEach(([type, text]) => {
          setTimeout(() => {
            const entry = addLog(type, text);
            emitLog(entry);
          }, delay);
          delay += 600;
        });
        setTimeout(() => {
          demoState.status = 'online';
          demoState.uptime = Date.now();
          io.to('dashboard').emit('server:status', 'online');
        }, delay);
      }, 500);
    }
  }

  function stopServer() {
    if (demoState.status !== 'online') return;
    demoState.status = 'stopping';
    io.to('dashboard').emit('server:status', 'stopping');

    const entry = addLog('warn', '[PANEL] Stopping server gracefully...');
    emitLog(entry);

    if (mcProcess) {
      mcProcess.stdin.write('stop\n');
    } else {
      // Demo mode
      setTimeout(() => {
        const logs = [
          ['info', '[Server thread/INFO]: Stopping the server'],
          ['info', '[Server thread/INFO]: Saving players'],
          ['info', '[Server thread/INFO]: Saving worlds'],
          ['info', '[Server thread/INFO]: Saving chunks for level world'],
          ['warn', '[PANEL] Server stopped.'],
        ];
        let delay = 0;
        logs.forEach(([type, text]) => {
          setTimeout(() => emitLog(addLog(type, text)), delay);
          delay += 400;
        });
        setTimeout(() => {
          demoState.status = 'offline';
          demoState.players = [];
          io.to('dashboard').emit('server:status', 'offline');
          io.to('dashboard').emit('server:players', []);
        }, delay);
      }, 200);
    }
  }

  function restartServer() {
    const entry = addLog('info', '[PANEL] Restarting server...');
    emitLog(entry);
    stopServer();
    setTimeout(() => startServer(), demoState.status === 'offline' ? 500 : 4000);
  }

  function killServer() {
    if (mcProcess) {
      mcProcess.kill('SIGKILL');
    } else {
      demoState.status = 'offline';
      demoState.players = [];
      io.to('dashboard').emit('server:status', 'offline');
    }
    const entry = addLog('error', '[PANEL] Server process force-killed.');
    emitLog(entry);
  }

  function sendCommand(cmd) {
    const entry = addLog('cmd', `> ${cmd}`);
    emitLog(entry);

    if (mcProcess) {
      mcProcess.stdin.write(cmd + '\n');
    } else {
      // Demo mode — simulate responses
      const responses = {
        'list': ['[Server thread/INFO]: There are 3/20 players: Cello_Dev, xXNight_OwlXx, StarFish99'],
        'tps': ['[Server thread/INFO]: TPS from last 1m, 5m, 15m: 19.98, 19.95, 19.91'],
        'version': ['[Server thread/INFO]: This server is running Paper version git-Paper-142'],
        'plugins': ['[Server thread/INFO]: Plugins (4): EssentialsX, LuckPerms, WorldEdit, Vault'],
        'help': ['[Server thread/INFO]: Use /help <page> to see all commands.'],
      };
      const lower = cmd.toLowerCase().replace(/^\//, '');
      const resp = responses[lower];
      if (resp) {
        setTimeout(() => {
          resp.forEach(r => emitLog(addLog('info', r)));
        }, 100);
      } else {
        setTimeout(() => {
          emitLog(addLog('info', `[Server thread/INFO]: Command executed: ${cmd}`));
        }, 100);
      }
    }
  }

  function getState() {
    return {
      status: demoState.status,
      players: demoState.players,
      tps: parseFloat(demoState.tps.toFixed(2)),
      mspt: demoState.mspt,
      ram: demoState.ram,
      cpu: Math.round(demoState.cpu),
      disk: demoState.disk,
      version: demoState.version,
      java: demoState.java,
      port: demoState.port,
      uptime: Date.now() - demoState.uptime,
      logs: logBuffer.slice(-100)
    };
  }

  // Start background intervals
  startStatsInterval();
  startLogInterval();

  return {
    startServer, stopServer, restartServer, killServer, sendCommand, getState,
    getPlayers: () => demoState.players,
    setPlayers: (p) => { demoState.players = p; },
    getStatus: () => demoState.status,
    getLogs: (n = 100) => logBuffer.slice(-n),
    addLog, emitLog
  };
}

module.exports = { setupDaemon };
