import React, { useState } from 'react';
import { useStore } from '../store';
import { useBreakpoint } from '../hooks/useBreakpoint';
import api from '../utils/api';
import { Card, CardHeader, CardTitle, Badge, Btn } from '../components/UI';
import toast from 'react-hot-toast';

const inputStyle = {
  width: '100%', background: 'var(--bg-700)', border: '1px solid var(--border-em)',
  borderRadius: 7, padding: '10px 12px', color: 'var(--text-primary)',
  fontFamily: 'var(--font-mono)', fontSize: 13, outline: 'none', boxSizing: 'border-box',
};

export default function Players() {
  const players = useStore(s => s.players);
  const user = useStore(s => s.user);
  const { isMobile } = useBreakpoint();
  const role = user?.role || 'moderator';
  const canManageServer = role === 'owner' || role === 'admin';

  const [actionTarget, setActionTarget] = useState(null);
  const [teleportTarget, setTeleportTarget] = useState('');
  const [kickReason, setKickReason] = useState('Kicked by admin');
  const [banReason, setBanReason] = useState('Banned by admin');
  const [wlPlayer, setWlPlayer] = useState('');
  const [announceMsg, setAnnounceMsg] = useState('');
  const [offlinePlayer, setOfflinePlayer] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const action = async (endpoint, data) => {
    try {
      const res = await api.post(`/players/${endpoint}`, data);
      toast.success(res.data.message);
      setActionTarget(null);
    } catch (err) { toast.error(err.response?.data?.error || 'Action failed'); }
  };
  const cmd = async (command) => {
    try { await api.post('/server/command', { command }); toast.success(`/${command}`); }
    catch { toast.error('Failed'); }
  };
  const sendAnnounce = async () => {
    if (!announceMsg.trim()) return;
    await cmd(`say [CelloSMP] ${announceMsg}`);
    setAnnounceMsg('');
  };

  const PingBar = ({ ping }) => {
    const filled = ping < 50 ? 5 : ping < 100 ? 4 : ping < 150 ? 3 : ping < 200 ? 2 : 1;
    const color = filled >= 4 ? 'var(--green)' : filled >= 3 ? 'var(--yellow)' : 'var(--red)';
    return (
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 2 }}>
        {[1,2,3,4,5].map(b => (
          <div key={b} style={{ width: 3, height: 4 + b * 2.5, borderRadius: 1, background: b <= filled ? color : 'var(--bg-600)' }}/>
        ))}
        <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color, marginLeft: 4 }}>{ping}ms</span>
      </div>
    );
  };

  const SidebarContent = () => (
    <>
      <Card>
        <CardHeader><CardTitle icon="speakerphone">broadcast</CardTitle></CardHeader>
        <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <input value={announceMsg} onChange={e => setAnnounceMsg(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendAnnounce()} placeholder="Message all players…" style={inputStyle}/>
          <Btn icon="speakerphone" variant="primary" style={{ justifyContent: 'center' }} onClick={sendAnnounce}>broadcast</Btn>
        </div>
      </Card>

      <Card>
        <CardHeader><CardTitle icon="bolt">quick commands</CardTitle></CardHeader>
        <div style={{ padding: 14, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          {[
            { label: 'save world',    icon: 'device-floppy', c: 'save-all' },
            { label: 'WL on',         icon: 'shield-check',  c: 'whitelist on' },
            { label: 'WL off',        icon: 'shield-x',      c: 'whitelist off' },
            { label: 'list players',  icon: 'list',          c: 'list' },
            { label: 'time day',      icon: 'sun',           c: 'time set day' },
            { label: 'time night',    icon: 'moon',          c: 'time set night' },
            { label: 'weather clear', icon: 'cloud-off',     c: 'weather clear' },
            { label: 'diff hard',     icon: 'sword',         c: 'difficulty hard' },
          ].map(({ label, icon, c }) => (
            <Btn key={label} size="sm" icon={icon} variant="ghost" style={{ justifyContent: 'flex-start', fontSize: 11 }} onClick={() => cmd(c)}>{label}</Btn>
          ))}
        </div>
      </Card>

      {canManageServer && (
        <Card>
          <CardHeader><CardTitle icon="list-check">whitelist</CardTitle></CardHeader>
          <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <input value={wlPlayer} onChange={e => setWlPlayer(e.target.value)} placeholder="player name" style={inputStyle}/>
            <div style={{ display: 'flex', gap: 6 }}>
              <Btn size="sm" icon="plus" variant="primary" style={{ flex: 1, justifyContent: 'center' }} onClick={() => { if (wlPlayer) { action('whitelist/add', { player: wlPlayer }); setWlPlayer(''); } }}>add</Btn>
              <Btn size="sm" icon="minus" variant="danger" style={{ flex: 1, justifyContent: 'center' }} onClick={() => { if (wlPlayer) { action('whitelist/remove', { player: wlPlayer }); setWlPlayer(''); } }}>remove</Btn>
            </div>
          </div>
        </Card>
      )}

      {canManageServer && (
        <Card>
          <CardHeader><CardTitle icon="user-x">offline actions</CardTitle></CardHeader>
          <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <input value={offlinePlayer} onChange={e => setOfflinePlayer(e.target.value)} placeholder="offline player name" style={inputStyle}/>
            <div style={{ display: 'flex', gap: 6 }}>
              <Btn size="sm" icon="ban" variant="danger" style={{ flex: 1, justifyContent: 'center' }} onClick={() => { if (offlinePlayer) { cmd(`ban ${offlinePlayer}`); setOfflinePlayer(''); } }}>ban</Btn>
              <Btn size="sm" icon="lock-open" variant="ghost" style={{ flex: 1, justifyContent: 'center' }} onClick={() => { if (offlinePlayer) { cmd(`pardon ${offlinePlayer}`); setOfflinePlayer(''); } }}>unban</Btn>
            </div>
          </div>
        </Card>
      )}
    </>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, animation: 'slideIn 0.2s ease' }}>

      {/* Mobile tools toggle */}
      {isMobile && (
        <div style={{ display: 'flex', gap: 8 }}>
          <Btn icon="users" variant={!sidebarOpen ? 'primary' : 'ghost'} style={{ flex: 1, justifyContent: 'center' }} onClick={() => setSidebarOpen(false)}>Players</Btn>
          <Btn icon="bolt" variant={sidebarOpen ? 'primary' : 'ghost'} style={{ flex: 1, justifyContent: 'center' }} onClick={() => setSidebarOpen(true)}>Tools</Btn>
        </div>
      )}

      {/* Mobile: show either player list or tools */}
      {isMobile ? (
        sidebarOpen ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}><SidebarContent/></div>
        ) : (
          <PlayerList players={players} canManageServer={canManageServer} action={action} setActionTarget={setActionTarget} PingBar={PingBar}/>
        )
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 14 }}>
          <PlayerList players={players} canManageServer={canManageServer} action={action} setActionTarget={setActionTarget} PingBar={PingBar}/>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}><SidebarContent/></div>
        </div>
      )}

      {/* Action Modal */}
      {actionTarget && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 200, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', padding: isMobile ? 0 : 16 }}
          onClick={() => setActionTarget(null)}>
          <div style={{
            background: 'var(--bg-850)', border: '1px solid var(--border-em)',
            borderRadius: isMobile ? '20px 20px 0 0' : 12,
            padding: '24px 20px', width: '100%', maxWidth: isMobile ? '100%' : 360,
            animation: 'slideIn 0.15s ease', paddingBottom: isMobile ? 'calc(24px + env(safe-area-inset-bottom))' : 24,
          }} onClick={e => e.stopPropagation()}>
            {isMobile && <div style={{ width: 36, height: 3, background: 'var(--bg-600)', borderRadius: 2, margin: '0 auto 20px' }}/>}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <img src={`https://crafatar.com/avatars/${actionTarget.player.uuid || actionTarget.player.name}?size=32&overlay`} alt="" style={{ width: 32, height: 32, borderRadius: 5, imageRendering: 'pixelated' }} onError={e => e.target.style.display='none'}/>
              <h3 style={{ fontSize: 16, fontWeight: 700, textTransform: 'capitalize' }}>
                {actionTarget.type} <span style={{ color: 'var(--yellow)' }}>{actionTarget.player.name}</span>
              </h3>
            </div>
            {actionTarget.type === 'kick' && (<>
              <label style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', letterSpacing: '0.08em' }}>REASON</label>
              <input value={kickReason} onChange={e => setKickReason(e.target.value)} style={{ ...inputStyle, marginTop: 6, marginBottom: 16 }}/>
              <div style={{ display: 'flex', gap: 8 }}>
                <Btn variant="ghost" onClick={() => setActionTarget(null)} style={{ flex: 1, justifyContent: 'center' }}>cancel</Btn>
                <Btn variant="danger" icon="door-exit" onClick={() => action('kick', { player: actionTarget.player.name, reason: kickReason })} style={{ flex: 1, justifyContent: 'center' }}>kick</Btn>
              </div>
            </>)}
            {actionTarget.type === 'ban' && (<>
              <label style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', letterSpacing: '0.08em' }}>REASON</label>
              <input value={banReason} onChange={e => setBanReason(e.target.value)} style={{ ...inputStyle, marginTop: 6, marginBottom: 16 }}/>
              <div style={{ display: 'flex', gap: 8 }}>
                <Btn variant="ghost" onClick={() => setActionTarget(null)} style={{ flex: 1, justifyContent: 'center' }}>cancel</Btn>
                <Btn variant="danger" icon="ban" onClick={() => action('ban', { player: actionTarget.player.name, reason: banReason })} style={{ flex: 1, justifyContent: 'center' }}>ban</Btn>
              </div>
            </>)}
            {actionTarget.type === 'teleport' && (<>
              <label style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', letterSpacing: '0.08em' }}>DESTINATION (player or X Y Z)</label>
              <input value={teleportTarget} onChange={e => setTeleportTarget(e.target.value)} placeholder="Steve or 100 64 -200" style={{ ...inputStyle, marginTop: 6, marginBottom: 16 }}/>
              <div style={{ display: 'flex', gap: 8 }}>
                <Btn variant="ghost" onClick={() => setActionTarget(null)} style={{ flex: 1, justifyContent: 'center' }}>cancel</Btn>
                <Btn variant="primary" icon="location" onClick={() => action('teleport', { player: actionTarget.player.name, target: teleportTarget })} style={{ flex: 1, justifyContent: 'center' }}>teleport</Btn>
              </div>
            </>)}
          </div>
        </div>
      )}
    </div>
  );
}

function PlayerList({ players, canManageServer, action, setActionTarget, PingBar }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle icon="users">online players</CardTitle>
        <Badge color={players.length > 0 ? 'green' : 'gray'}>{players.length}/20 online</Badge>
      </CardHeader>
      {players.length === 0 ? (
        <div style={{ padding: '40px 0', textAlign: 'center' }}>
          <i className="ti ti-moon" style={{ fontSize: 32, color: 'var(--bg-600)', display: 'block', marginBottom: 10 }}/>
          <span style={{ fontSize: 13, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>Server is quiet right now</span>
        </div>
      ) : players.map(player => (
        <div key={player.name} style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <div style={{ position: 'relative', flexShrink: 0 }}>
                <img src={`https://crafatar.com/avatars/${player.uuid || player.name}?size=36&overlay`} alt={player.name}
                  onError={e => { e.target.style.display='none'; e.target.nextSibling.style.display='flex'; }}
                  style={{ width: 36, height: 36, borderRadius: 6, imageRendering: 'pixelated', border: '1px solid var(--border-em)' }}/>
                <div style={{ width: 36, height: 36, borderRadius: 6, background: 'var(--bg-700)', display: 'none', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, color: 'var(--yellow)', fontFamily: 'var(--font-mono)', border: '1px solid var(--border-em)' }}>
                  {player.name.slice(0,2).toUpperCase()}
                </div>
                <div style={{ position: 'absolute', bottom: -2, right: -2, width: 9, height: 9, borderRadius: '50%', background: 'var(--green)', border: '2px solid var(--bg-800)' }}/>
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{player.name}</span>
                  {player.op && <Badge color="yellow">OP</Badge>}
                </div>
                <div style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginTop: 2 }}>
                  {Math.floor((player.playtime||0)/60)}h {(player.playtime||0)%60}m played
                </div>
              </div>
            </div>
            <PingBar ping={player.ping || 0}/>
          </div>
          {/* Action buttons on a second row so they never overflow */}
          <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
            <Btn size="sm" icon="location" variant="ghost" onClick={() => setActionTarget({ type: 'teleport', player })}>tp</Btn>
            {canManageServer && (
              <Btn size="sm" icon="star" variant="ghost" onClick={() => action(player.op ? 'deop' : 'op', { player: player.name })}>{player.op ? 'deop' : 'op'}</Btn>
            )}
            <Btn size="sm" icon="door-exit" variant="ghost" onClick={() => setActionTarget({ type: 'kick', player })}>kick</Btn>
            <Btn size="sm" icon="ban" variant="danger" onClick={() => setActionTarget({ type: 'ban', player })}>ban</Btn>
          </div>
        </div>
      ))}
    </Card>
  );
}
