import React, { useEffect, useState } from 'react';
import { useStore } from '../store';
import { useSocket } from '../hooks/useSocket';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { StatCard, Card, CardHeader, CardTitle, StatusDot, Badge, ResourceBar, Btn, formatUptime } from '../components/UI';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import toast from 'react-hot-toast';

const MAX_HISTORY = 60;
const OCI_RAM_MAX = 24;
const OCI_CPU_CORES = 4;

export default function Dashboard() {
  const serverStatus = useStore(s => s.serverStatus);
  const serverStats = useStore(s => s.serverStats);
  const serverInfo = useStore(s => s.serverInfo);
  const players = useStore(s => s.players);
  const user = useStore(s => s.user);
  const { serverAction } = useSocket();
  const { isMobile, isTablet, bp } = useBreakpoint();
  const role = user?.role || 'moderator';
  const canControlServer = role === 'owner' || role === 'admin';
  const canKill = role === 'owner';
  const [history, setHistory] = useState([]);
  const [uptime, setUptime] = useState(0);
  const [announceMsg, setAnnounceMsg] = useState('');
  const [confirmAction, setConfirmAction] = useState(null);

  useEffect(() => {
    setHistory(h => [...h, {
      t: new Date().toLocaleTimeString('en', { hour12: false, hour: '2-digit', minute: '2-digit' }),
      cpu: Math.round(serverStats.cpu),
      tps: parseFloat((serverStats.tps || 20).toFixed(2))
    }].slice(-MAX_HISTORY));
    setUptime(serverStats.uptime || 0);
  }, [serverStats]);

  const handleAction = (action) => {
    if (action === 'kill' || action === 'stop') { setConfirmAction(action); return; }
    doAction(action);
  };
  const doAction = (action) => {
    const labels = { start: 'Starting…', stop: 'Stopping…', restart: 'Restarting…', kill: '⚡ Force killed!' };
    serverAction(action);
    toast.success(labels[action] || action);
    setConfirmAction(null);
  };
  const sendAnnounce = async () => {
    if (!announceMsg.trim()) return;
    try {
      const api = (await import('../utils/api')).default;
      await api.post('/server/command', { command: `say [Announcement] ${announceMsg}` });
      toast.success('Announcement sent!');
      setAnnounceMsg('');
    } catch { toast.error('Failed to send'); }
  };

  const tpsColor = serverStats.tps >= 19 ? 'var(--green)' : serverStats.tps >= 15 ? 'var(--yellow)' : 'var(--red)';
  const tpsHealth = serverStats.tps >= 19 ? 'stable' : serverStats.tps >= 15 ? 'degraded' : 'critical';
  const chartTip = { background: 'var(--bg-800)', border: '1px solid var(--border-em)', borderRadius: 6, fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-primary)' };

  // Grid columns adapt to screen
  const statCols = isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)';
  const mainCols = isMobile ? '1fr' : isTablet ? '1fr' : '1fr 1fr';
  const bottomCols = isMobile ? '1fr' : isTablet ? '1fr' : '1fr 1fr';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? 10 : 16, animation: 'slideIn 0.2s ease' }}>

      {/* Stat row */}
      <div style={{ display: 'grid', gridTemplateColumns: statCols, gap: isMobile ? 8 : 12 }}>
        <StatCard label="TPS" value={<><span style={{ color: tpsColor }}>{(serverStats.tps || 20).toFixed(isMobile ? 1 : 2)}</span><span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 400 }}>/20</span></>} sub={<span style={{ color: tpsColor }}>● {tpsHealth}</span>} accent="yellow" />
        <StatCard label="RAM" value={<>{(serverStats.ram?.used || 0).toFixed(1)}<span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 400 }}>GB</span></>} sub={`${serverStats.ram?.pct || 0}% of ${serverStats.ram?.max || 8}GB`} accent="green" />
        <StatCard label="CPU" value={<>{Math.round(serverStats.cpu || 0)}<span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 400 }}>%</span></>} sub="ARM A1 Cores" accent="blue" />
        <StatCard label="Players" value={<>{players.length}<span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 400 }}>/20</span></>} sub={`Up ${formatUptime(uptime)}`} accent="gray" />
      </div>

      {/* Chart + Controls */}
      <div style={{ display: 'grid', gridTemplateColumns: mainCols, gap: isMobile ? 10 : 16 }}>
        <Card>
          <CardHeader>
            <CardTitle icon="chart-line">live metrics</CardTitle>
            <div style={{ display: 'flex', gap: 10 }}>
              <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--blue)' }}>— CPU%</span>
              <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--yellow)' }}>— TPS</span>
            </div>
          </CardHeader>
          <div style={{ padding: '10px 4px 4px' }}>
            <ResponsiveContainer width="100%" height={isMobile ? 120 : 150}>
              <AreaChart data={history} margin={{ left: 0, right: 8, top: 4, bottom: 0 }}>
                <defs>
                  <linearGradient id="cpuG" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--blue)" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="var(--blue)" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="tpsG" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--yellow)" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="var(--yellow)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="t" tick={false} axisLine={false} tickLine={false}/>
                <YAxis domain={[0,100]} tick={{ fontSize: 9, fill: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }} tickLine={false} axisLine={false} width={22}/>
                <Tooltip contentStyle={chartTip} labelStyle={{ color: 'var(--text-secondary)' }}/>
                <Area type="monotone" dataKey="cpu" stroke="var(--blue)" fill="url(#cpuG)" dot={false} strokeWidth={1.5} name="CPU%"/>
                <Area type="monotone" dataKey="tps" stroke="var(--yellow)" fill="url(#tpsG)" dot={false} strokeWidth={1.5} name="TPS"/>
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle icon="server-2">server control</CardTitle>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <StatusDot status={serverStatus}/>
              <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: serverStatus === 'online' ? 'var(--green)' : 'var(--text-muted)' }}>{serverStatus}</span>
            </div>
          </CardHeader>
          {[
            ['version', serverInfo.version],
            ['java', serverInfo.java || 'OpenJDK 21'],
            ['port', `:${serverInfo.port || 25565}`],
            ['uptime', formatUptime(uptime)],
            ['address', 'play.cellosmp.net'],
          ].map(([k,v]) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 16px', borderBottom: '1px solid var(--border)' }}>
              <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>{k}</span>
              <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>{v}</span>
            </div>
          ))}
          <div style={{ padding: 14 }}>
            {!canControlServer ? (
              <div style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <i className="ti ti-lock" style={{ fontSize: 13 }}/>Server controls require admin or owner
              </div>
            ) : serverStatus === 'online' || serverStatus === 'starting' ? (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <Btn icon="refresh" variant="primary" onClick={() => handleAction('restart')} style={{ flex: 1, justifyContent: 'center', minWidth: 80 }}>restart</Btn>
                <Btn icon="player-stop" variant="default" onClick={() => handleAction('stop')} style={{ flex: 1, justifyContent: 'center', minWidth: 80 }}>stop</Btn>
                {canKill && <Btn icon="skull" variant="danger" onClick={() => handleAction('kill')} style={{ flex: 1, justifyContent: 'center', minWidth: 80 }}>kill</Btn>}
              </div>
            ) : (
              <Btn icon="player-play" variant="primary" onClick={() => handleAction('start')} style={{ width: '100%', justifyContent: 'center' }}>start server</Btn>
            )}
          </div>
        </Card>
      </div>

      {/* Players + Resources */}
      <div style={{ display: 'grid', gridTemplateColumns: bottomCols, gap: isMobile ? 10 : 16 }}>
        <Card>
          <CardHeader>
            <CardTitle icon="users">online players</CardTitle>
            <Badge color="gray">{players.length}/20</Badge>
          </CardHeader>
          {players.length === 0 ? (
            <div style={{ padding: '28px 0', textAlign: 'center' }}>
              <i className="ti ti-moon" style={{ fontSize: 28, color: 'var(--bg-600)', display: 'block', marginBottom: 8 }}/>
              <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>No players online</span>
            </div>
          ) : players.map(p => (
            <div key={p.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '9px 16px', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <img src={`https://crafatar.com/avatars/${p.uuid || p.name}?size=28&overlay`} alt={p.name}
                  onError={e => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
                  style={{ width: 28, height: 28, borderRadius: 5, imageRendering: 'pixelated' }}/>
                <div style={{ width: 28, height: 28, borderRadius: 5, background: 'var(--bg-700)', display: 'none', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, color: 'var(--yellow)', fontFamily: 'var(--font-mono)' }}>
                  {p.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>{p.name}</div>
                  <div style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                    {p.op ? <span style={{ color: 'var(--yellow)' }}>★ OP · </span> : ''}{Math.floor((p.playtime||0)/60)}h
                  </div>
                </div>
              </div>
              <Badge color={p.ping < 100 ? 'green' : p.ping < 200 ? 'yellow' : 'red'}>{p.ping}ms</Badge>
            </div>
          ))}
        </Card>

        <div style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? 10 : 12 }}>
          <Card>
            <CardHeader>
              <CardTitle icon="activity">resources</CardTitle>
              <Badge color={serverStats.tps >= 19 ? 'green' : serverStats.tps >= 15 ? 'yellow' : 'red'}>TPS {tpsHealth}</Badge>
            </CardHeader>
            <ResourceBar label="RAM" value={serverStats.ram?.used || 0} max={serverStats.ram?.max || 8} unit=" GB" color="var(--yellow)"/>
            <ResourceBar label="CPU" value={Math.round(serverStats.cpu || 0)} max={100} unit="%" color="var(--blue)"/>
            <ResourceBar label="TPS" value={Math.min(serverStats.tps || 20, 20)} max={20} unit="" color="var(--green)"/>
            <ResourceBar label="Disk" value={serverStats.disk?.pct || 38} max={100} unit="%" color="var(--gray-300)"/>
          </Card>

          {canControlServer && (
            <Card>
              <CardHeader><CardTitle icon="speakerphone">broadcast</CardTitle></CardHeader>
              <div style={{ padding: 14, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input value={announceMsg} onChange={e => setAnnounceMsg(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendAnnounce()}
                  placeholder="Announce to all players…"
                  style={{ flex: 1, minWidth: 120, background: 'var(--bg-700)', border: '1px solid var(--border-em)', borderRadius: 7, padding: '8px 12px', color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', fontSize: 12, outline: 'none' }}/>
                <Btn icon="send" variant="primary" onClick={sendAnnounce}>send</Btn>
              </div>
            </Card>
          )}

          {!isMobile && (
            <Card style={{ borderColor: 'rgba(245,197,24,0.15)' }}>
              <CardHeader>
                <CardTitle icon="cloud">oracle cloud free tier</CardTitle>
                <Badge color="yellow">ARM A1</Badge>
              </CardHeader>
              <div style={{ padding: '8px 16px' }}>
                {[
                  ['Instance', 'A1.Flex'],
                  ['OCPUs', `${OCI_CPU_CORES} cores`],
                  ['RAM', `${OCI_RAM_MAX} GB`],
                  ['Disk', '200 GB'],
                  ['Network', '10 Gbps'],
                ].map(([k,v]) => (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px solid var(--border)' }}>
                    <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>{k}</span>
                    <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>{v}</span>
                  </div>
                ))}
                <div style={{ marginTop: 8, fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                  💡 Use <code style={{ color: 'var(--yellow)' }}>-Xmx18G</code> for Paper to keep OS headroom.
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Confirm modal */}
      {confirmAction && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
          onClick={() => setConfirmAction(null)}>
          <div style={{ background: 'var(--bg-850)', border: '1px solid var(--border-em)', borderRadius: 12, padding: '24px 20px', width: '100%', maxWidth: 340, animation: 'slideIn 0.15s ease' }}
            onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <i className={`ti ti-${confirmAction === 'kill' ? 'skull' : 'player-stop'}`} style={{ fontSize: 22, color: 'var(--red)' }}/>
              <h3 style={{ fontSize: 16, fontWeight: 700, textTransform: 'capitalize' }}>{confirmAction} server?</h3>
            </div>
            <p style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: 20, lineHeight: 1.6 }}>
              {confirmAction === 'kill' ? 'Force-kills the Java process. Unsaved progress will be lost.' : 'Gracefully stops the server. Players will be disconnected.'}
            </p>
            <div style={{ display: 'flex', gap: 8 }}>
              <Btn variant="ghost" onClick={() => setConfirmAction(null)} style={{ flex: 1, justifyContent: 'center' }}>cancel</Btn>
              <Btn variant="danger" icon={confirmAction === 'kill' ? 'skull' : 'player-stop'} onClick={() => doAction(confirmAction)} style={{ flex: 1, justifyContent: 'center' }}>
                confirm {confirmAction}
              </Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
