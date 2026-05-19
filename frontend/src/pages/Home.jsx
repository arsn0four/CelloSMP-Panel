import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { io } from 'socket.io-client';

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || (
  process.env.NODE_ENV === 'production' ? window.location.origin : 'http://localhost:3001'
);

const STATUS_META = {
  online:   { color: '#4ade80', glow: 'rgba(74,222,128,0.4)', label: 'ONLINE' },
  offline:  { color: '#6b7280', glow: 'transparent',           label: 'OFFLINE' },
  starting: { color: '#f5c518', glow: 'rgba(245,197,24,0.4)',  label: 'STARTING' },
  stopping: { color: '#fb923c', glow: 'rgba(251,146,60,0.3)',  label: 'STOPPING' },
  unknown:  { color: '#6b7280', glow: 'transparent',           label: 'UNKNOWN' },
};

function formatUptime(s) {
  if (!s) return '—';
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export default function Home() {
  const navigate = useNavigate();
  const { isMobile, isTablet } = useBreakpoint();
  const token = useStore(s => s.token);
  const [state, setState] = useState({
    status: 'unknown', players: [], playerCount: 0,
    tps: 20, cpu: 0, ram: { used: 0, max: 8, pct: 0 },
    uptime: 0, version: '—', port: 25565,
  });
  const [copied, setCopied] = useState(false);
  const [tick, setTick] = useState(0);
  const canvasRef = useRef(null);

  useEffect(() => { if (token) navigate('/panel'); }, [token]);

  // Animated particle background
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;
    const particles = Array.from({ length: 28 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.5 + 0.4,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      o: Math.random() * 0.4 + 0.1,
    }));

    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(245,197,24,${p.o})`;
        ctx.fill();
      });
      animId = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(animId); window.removeEventListener('resize', resize); };
  }, []);

  // Live clock tick for uptime display
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  // Guest socket connection
  useEffect(() => {
    const socket = io(SOCKET_URL, { reconnection: true, reconnectionDelay: 3000 });
    socket.on('server:state', d => setState(d));
    socket.on('server:stats', s => setState(p => ({ ...p, ...s })));
    socket.on('server:status', s => setState(p => ({ ...p, status: s })));
    socket.on('server:players', pl => setState(p => ({ ...p, players: pl, playerCount: pl.length })));
    return () => socket.disconnect();
  }, []);

  const copyIP = () => {
    navigator.clipboard.writeText('play.cellosmp.net').then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const sm = STATUS_META[state.status] || STATUS_META.unknown;
  const isOnline = state.status === 'online';
  const tpsGood = state.tps >= 18;

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0a', color: '#f0f0f0', display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden' }}>

      {/* Particle canvas */}
      <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 0 }} />

      {/* Radial glow behind hero */}
      <div style={{
        position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)',
        width: 800, height: 500,
        background: 'radial-gradient(ellipse at 50% 0%, rgba(245,197,24,0.09) 0%, transparent 70%)',
        pointerEvents: 'none', zIndex: 0,
      }} />

      {/* ── Navbar ── */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: 'rgba(10,10,10,0.88)', backdropFilter: 'blur(14px)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
      }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', height: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 34, height: 34, background: '#f5c518', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
                <rect x="2" y="2" width="5" height="5" rx="1" fill="#000"/>
                <rect x="9" y="2" width="5" height="5" rx="1" fill="#000"/>
                <rect x="2" y="9" width="5" height="5" rx="1" fill="#000"/>
                <rect x="9" y="9" width="5" height="5" rx="1" fill="#000" opacity="0.4"/>
              </svg>
            </div>
            <span style={{ fontSize: 18, fontWeight: 800, letterSpacing: '0.02em', fontFamily: 'Syne, sans-serif' }}>
              Cello<span style={{ color: '#f5c518' }}>SMP</span>
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 20, padding: '5px 12px' }}>
              <div style={{
                width: 7, height: 7, borderRadius: '50%', background: sm.color,
                boxShadow: isOnline ? `0 0 10px ${sm.glow}` : 'none',
                animation: isOnline ? 'pulse 2s infinite' : 'none',
              }} />
              <span style={{ fontSize: 11, fontFamily: 'monospace', letterSpacing: '0.08em', color: sm.color }}>{sm.label}</span>
            </div>
            <button onClick={() => navigate('/login')} style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: '#f5c518', border: 'none', borderRadius: 8,
              color: '#000', fontWeight: 700, fontSize: 13, cursor: 'pointer', padding: '8px 18px',
              fontFamily: 'Syne, sans-serif', letterSpacing: '0.02em',
            }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>
              Staff Login
            </button>
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section style={{ position: 'relative', zIndex: 1, padding: '80px 24px 64px', textAlign: 'center' }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 8,
          background: 'rgba(245,197,24,0.08)', border: '1px solid rgba(245,197,24,0.2)',
          borderRadius: 20, padding: '6px 16px', marginBottom: 28,
          fontSize: 10, fontFamily: 'monospace', letterSpacing: '0.14em', color: '#f5c518',
        }}>
          <span>✦</span> MINECRAFT SURVIVAL SMP <span>✦</span>
        </div>

        <h1 style={{ fontSize: 'clamp(32px, 8vw, 62px)', fontWeight: 900, lineHeight: 1.05, margin: '0 0 20px', fontFamily: 'Syne, sans-serif', letterSpacing: '-0.03em' }}>
          Welcome to<br /><span style={{ color: '#f5c518' }}>CelloSMP</span>
        </h1>

        <p style={{ fontSize: 16, color: '#6b7280', marginBottom: 40, fontFamily: 'monospace', lineHeight: 1.7, maxWidth: 480, margin: '0 auto 40px' }}>
          A community-driven Minecraft SMP. Build, explore, and survive together on our dedicated server.
        </p>

        {/* IP Copy bar */}
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 0, background: '#111', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, overflow: 'hidden', marginBottom: 48 }}>
          <div style={{ padding: '10px 20px', fontFamily: 'monospace', fontSize: 14, color: '#f0f0f0', letterSpacing: '0.04em' }}>
            play.cellosmp.net
          </div>
          <button onClick={copyIP} style={{
            padding: '10px 18px', background: copied ? 'rgba(74,222,128,0.15)' : 'rgba(245,197,24,0.12)',
            border: 'none', borderLeft: '1px solid rgba(255,255,255,0.08)',
            color: copied ? '#4ade80' : '#f5c518', cursor: 'pointer', fontFamily: 'monospace', fontSize: 12,
            display: 'flex', alignItems: 'center', gap: 6, transition: 'all 0.2s', letterSpacing: '0.04em',
          }}>
            {copied
              ? <><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg> copied!</>
              : <><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> copy IP</>
            }
          </button>
        </div>

        {/* Stat strip */}
        <div style={{
          display: 'flex', flexWrap: 'wrap', alignItems: 'stretch', gap: 0, maxWidth: '100%', width: '100%', justifyContent: 'center',
          background: '#111', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, overflow: 'hidden',
        }}>
          {[
            { label: 'PLAYERS', value: `${state.playerCount} / 20`, color: state.playerCount > 0 ? '#4ade80' : '#6b7280' },
            { label: 'TPS', value: (state.tps || 20).toFixed(1), color: tpsGood ? '#4ade80' : '#f5c518' },
            { label: 'VERSION', value: state.version || '—', color: '#f0f0f0' },
            { label: 'UPTIME', value: formatUptime(state.uptime + tick), color: '#60a5fa' },
            { label: 'STATUS', value: sm.label, color: sm.color },
          ].map(({ label, value, color }, i, arr) => (
            <div key={label} style={{
              padding: 'clamp(10px,3vw,16px) clamp(14px,4vw,28px)', textAlign: 'center', minWidth: 100,
              borderRight: i < arr.length - 1 ? '1px solid rgba(255,255,255,0.06)' : 'none',
            }}>
              <div style={{ fontSize: 9, fontFamily: 'monospace', letterSpacing: '0.12em', color: '#4a4a4a', marginBottom: 6 }}>{label}</div>
              <div style={{ fontSize: 20, fontWeight: 800, fontFamily: 'Syne, sans-serif', color }}>{value}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Info cards row ── */}
      <section style={{ position: 'relative', zIndex: 1, maxWidth: 1100, margin: '0 auto', padding: '0 24px 40px', width: '100%', boxSizing: 'border-box' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: 16 }}>

          {/* How to join */}
          <InfoCard icon="🎮" title="How to Join">
            <ol style={{ paddingLeft: 18, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                'Open Minecraft Java Edition',
                'Click Multiplayer → Add Server',
                <>Enter <code style={{ background: 'rgba(245,197,24,0.1)', color: '#f5c518', padding: '1px 5px', borderRadius: 3 }}>play.cellosmp.net</code></>,
                'Join and start your adventure!',
              ].map((step, i) => (
                <li key={i} style={{ fontSize: 13, fontFamily: 'monospace', color: '#909090', lineHeight: 1.5 }}>{step}</li>
              ))}
            </ol>
          </InfoCard>

          {/* Server features */}
          <InfoCard icon="⚔️" title="Server Features">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {[
                'Survival SMP', 'Paper 1.21.11', 'Anti-Cheat',
                'Land Claiming', 'Economy', 'Player Shops',
                'Scheduled Backups', 'Custom Plugins',
                'Always Online',
              ].map(f => (
                <span key={f} style={{
                  fontSize: 11, fontFamily: 'monospace', padding: '4px 10px',
                  background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: 20, color: '#909090', letterSpacing: '0.02em',
                }}>{f}</span>
              ))}
            </div>
          </InfoCard>

          {/* Online players */}
          <InfoCard icon="👥" title="Online Now" badge={`${state.playerCount}/20`}>
            {(!state.players || state.players.length === 0) ? (
              <div style={{ textAlign: 'center', padding: '16px 0', color: '#4a4a4a', fontSize: 12, fontFamily: 'monospace' }}>
                No players online — be the first!
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {state.players.map((p, i) => (
                  <div key={p.name || i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <img
                      src={`https://crafatar.com/avatars/${p.name}?size=24&overlay`}
                      alt={p.name}
                      onError={e => e.target.style.display = 'none'}
                      style={{ width: 24, height: 24, borderRadius: 4, imageRendering: 'pixelated' }}
                    />
                    <span style={{ fontSize: 13, fontFamily: 'monospace', color: '#d0d0d0' }}>{p.name}</span>
                    <div style={{ marginLeft: 'auto', width: 7, height: 7, borderRadius: '50%', background: '#4ade80', boxShadow: '0 0 6px rgba(74,222,128,0.6)' }} />
                  </div>
                ))}
              </div>
            )}
          </InfoCard>

        </div>
      </section>

      {/* ── Rules banner ── */}
      <section style={{ position: 'relative', zIndex: 1, maxWidth: 1100, margin: '0 auto 40px', padding: '0 24px', width: '100%', boxSizing: 'border-box' }}>
        <div style={{
          background: 'linear-gradient(135deg, rgba(245,197,24,0.06) 0%, rgba(245,197,24,0.02) 100%)',
          border: '1px solid rgba(245,197,24,0.12)', borderRadius: 12, padding: '20px 24px',
          display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 16,
        }}>
          <div style={{ fontSize: 24 }}>📜</div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ fontSize: 12, fontWeight: 700, fontFamily: 'monospace', color: '#f5c518', letterSpacing: '0.08em', marginBottom: 4 }}>SERVER RULES</div>
            <div style={{ fontSize: 12, fontFamily: 'monospace', color: '#6b7280', lineHeight: 1.6 }}>
              No griefing · No hacking · Respect all players · No duping · Have fun!
            </div>
          </div>
          <button onClick={() => navigate('/login')} style={{
            background: 'rgba(245,197,24,0.1)', border: '1px solid rgba(245,197,24,0.2)',
            borderRadius: 7, color: '#f5c518', fontSize: 12, fontFamily: 'monospace',
            padding: '8px 16px', cursor: 'pointer', letterSpacing: '0.04em',
          }}>
            Staff Portal →
          </button>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer style={{
        position: 'relative', zIndex: 1, marginTop: 'auto',
        borderTop: '1px solid rgba(255,255,255,0.05)', padding: '16px 24px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        maxWidth: 1100, margin: 'auto auto 0', width: '100%', boxSizing: 'border-box',
      }}>
        <span style={{ fontSize: 11, fontFamily: 'monospace', color: '#2a2a2a' }}>
          CelloSMP © {new Date().getFullYear()} 
        </span>
        <button onClick={() => navigate('/login')} style={{
          background: 'none', border: 'none', cursor: 'pointer',
          fontSize: 11, fontFamily: 'monospace', color: '#3a3a3a',
          display: 'flex', alignItems: 'center', gap: 4,
        }}>
          Staff Login →
        </button>
      </footer>
    </div>
  );
}

function InfoCard({ icon, title, badge, children }) {
  return (
    <div style={{
      background: '#111', border: '1px solid rgba(255,255,255,0.06)',
      borderRadius: 12, overflow: 'hidden',
    }}>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.05)',
      }}>
        <span style={{ fontSize: 15 }}>{icon}</span>
        <span style={{ fontSize: 11, fontFamily: 'monospace', fontWeight: 700, letterSpacing: '0.08em', color: '#606060', textTransform: 'uppercase' }}>{title}</span>
        {badge && (
          <span style={{ marginLeft: 'auto', fontSize: 10, fontFamily: 'monospace', color: '#4a4a4a', background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 20, padding: '2px 8px' }}>
            {badge}
          </span>
        )}
      </div>
      <div style={{ padding: '14px 16px' }}>{children}</div>
    </div>
  );
}
