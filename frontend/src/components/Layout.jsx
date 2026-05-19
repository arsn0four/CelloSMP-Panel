import React, { useState } from 'react';
import { useStore } from '../store';
import { useSocket } from '../hooks/useSocket';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { StatusDot } from './UI';
import { useNavigate } from 'react-router-dom';

const NAV_ITEMS = [
  { id: 'dashboard', icon: 'layout-dashboard', label: 'Dashboard',  roles: ['owner', 'admin', 'moderator'] },
  { id: 'console',   icon: 'terminal-2',        label: 'Console',    roles: ['owner', 'admin', 'moderator'] },
  { id: 'files',     icon: 'folder',             label: 'Files',      roles: ['owner', 'admin'] },
  { id: 'players',   icon: 'users',              label: 'Players',    roles: ['owner', 'admin', 'moderator'] },
  null,
  { id: 'plugins',   icon: 'puzzle',             label: 'Plugins',    roles: ['owner', 'admin'] },
  { id: 'bots',      icon: 'robot',              label: 'Bots',       roles: ['owner', 'admin'] },
  { id: 'worlds',    icon: 'world',              label: 'Worlds',     roles: ['owner', 'admin'] },
  { id: 'backups',   icon: 'database',           label: 'Backups',    roles: ['owner', 'admin'] },
  { id: 'scheduler', icon: 'clock',              label: 'Scheduler',  roles: ['owner', 'admin'] },
  null,
  { id: 'users',     icon: 'users-cog',          label: 'Users',      roles: ['owner'] },
];

const ROLE_BADGE = {
  owner:     { color: '#f5c518', bg: 'rgba(245,197,24,0.12)', label: 'OWNER' },
  admin:     { color: '#60a5fa', bg: 'rgba(96,165,250,0.12)', label: 'ADMIN' },
  moderator: { color: '#34d399', bg: 'rgba(52,211,153,0.12)', label: 'MOD' },
};

export default function Layout({ children }) {
  const activeTab = useStore(s => s.activeTab);
  const setActiveTab = useStore(s => s.setActiveTab);
  const serverStatus = useStore(s => s.serverStatus);
  const serverStats = useStore(s => s.serverStats);
  const user = useStore(s => s.user);
  const logout = useStore(s => s.logout);
  const players = useStore(s => s.players);
  const navigate = useNavigate();
  const { isMobile, isTablet, isDesktop, bp } = useBreakpoint();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [hovered, setHovered] = useState(null);

  useSocket();

  const role = user?.role || 'moderator';
  const roleBadge = ROLE_BADGE[role] || ROLE_BADGE.moderator;

  const visibleNav = NAV_ITEMS.filter(item => {
    if (item === null) return true;
    return item.roles.includes(role);
  });

  const handleLogout = () => { logout(); navigate('/'); };

  const handleNavClick = (id) => {
    setActiveTab(id);
    setMobileNavOpen(false);
  };

  // ── MOBILE BOTTOM NAV (phones) ──────────────────────────────────────
  if (isMobile) {
    const bottomNav = visibleNav.filter(i => i !== null).slice(0, 5);
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100dvh', background: 'var(--bg-950)', overflow: 'hidden' }}>
        {/* Mobile top bar */}
        <div style={{
          height: 50, background: 'var(--bg-900)', borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 14px', flexShrink: 0, gap: 8,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 26, height: 26, background: 'var(--yellow)', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                <rect x="2" y="2" width="5" height="5" rx="1" fill="#000"/>
                <rect x="9" y="2" width="5" height="5" rx="1" fill="#000"/>
                <rect x="2" y="9" width="5" height="5" rx="1" fill="#000"/>
                <rect x="9" y="9" width="5" height="5" rx="1" fill="#000" opacity="0.4"/>
              </svg>
            </div>
            <span style={{ fontSize: 14, fontWeight: 800 }}>
              Cello<span style={{ color: 'var(--yellow)' }}>SMP</span>
            </span>
          </div>

          {/* Center: status + TPS */}
          <div style={{ display: 'flex', gap: 6, flex: 1, justifyContent: 'center' }}>
            <div style={mobileChip}>
              <StatusDot status={serverStatus} />
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-secondary)' }}>{serverStatus}</span>
            </div>
            <div style={mobileChip}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--yellow)' }}>{(serverStats.tps || 20).toFixed(1)} TPS</span>
            </div>
          </div>

          {/* Avatar / logout */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <div style={{
              width: 28, height: 28, borderRadius: '50%', background: 'var(--yellow)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 9, fontWeight: 700, color: '#000', fontFamily: 'var(--font-mono)',
              cursor: 'pointer',
            }} onClick={handleLogout} title="Logout">
              {user?.username?.slice(0, 2).toUpperCase() || 'CS'}
            </div>
          </div>
        </div>

        {/* Page title bar */}
        <div style={{
          height: 36, background: 'var(--bg-900)', borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', padding: '0 14px', gap: 8, flexShrink: 0,
        }}>
          <i className={`ti ti-${visibleNav.find(i => i?.id === activeTab)?.icon || 'layout-dashboard'}`}
            style={{ fontSize: 13, color: 'var(--yellow)' }} />
          <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            {visibleNav.find(i => i?.id === activeTab)?.label || 'Dashboard'}
          </span>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
            <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
              {players.length}/20 online
            </span>
            <div style={{
              padding: '2px 6px', borderRadius: 3, fontSize: 8,
              fontFamily: 'var(--font-mono)', fontWeight: 700, letterSpacing: '0.08em',
              color: roleBadge.color, background: roleBadge.bg,
            }}>{roleBadge.label}</div>
          </div>
        </div>

        {/* Main content */}
        <main style={{ flex: 1, overflowY: 'auto', padding: '12px', WebkitOverflowScrolling: 'touch' }}>
          {children}
        </main>

        {/* Bottom navigation bar */}
        <nav style={{
          height: 56, background: 'var(--bg-900)', borderTop: '1px solid var(--border)',
          display: 'flex', alignItems: 'stretch', flexShrink: 0,
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}>
          {bottomNav.map(item => {
            const isActive = activeTab === item.id;
            return (
              <button key={item.id} onClick={() => handleNavClick(item.id)} style={{
                flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center',
                justifyContent: 'center', gap: 3, border: 'none', cursor: 'pointer',
                background: isActive ? 'var(--yellow-bg)' : 'transparent',
                borderTop: isActive ? '2px solid var(--yellow)' : '2px solid transparent',
                color: isActive ? 'var(--yellow)' : 'var(--bg-500)',
                transition: 'all 0.12s',
              }}>
                <i className={`ti ti-${item.icon}`} style={{ fontSize: 20 }} />
                <span style={{ fontSize: 9, fontFamily: 'var(--font-mono)', letterSpacing: '0.05em' }}>{item.label}</span>
              </button>
            );
          })}
          {/* "More" button if more than 5 items */}
          {visibleNav.filter(i => i).length > 5 && (
            <button onClick={() => setMobileNavOpen(true)} style={{
              flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center',
              justifyContent: 'center', gap: 3, border: 'none', cursor: 'pointer',
              background: 'transparent', color: 'var(--bg-500)',
            }}>
              <i className="ti ti-dots" style={{ fontSize: 20 }} />
              <span style={{ fontSize: 9, fontFamily: 'var(--font-mono)' }}>More</span>
            </button>
          )}
        </nav>

        {/* Mobile "More" drawer */}
        {mobileNavOpen && (
          <div style={{
            position: 'fixed', inset: 0, zIndex: 200, display: 'flex', flexDirection: 'column',
            justifyContent: 'flex-end', background: 'rgba(0,0,0,0.7)',
          }} onClick={() => setMobileNavOpen(false)}>
            <div style={{
              background: 'var(--bg-900)', borderTop: '1px solid var(--border-em)',
              borderRadius: '20px 20px 0 0', padding: '20px 0 32px',
              animation: 'slideUp 0.2s ease',
            }} onClick={e => e.stopPropagation()}>
              <div style={{ width: 36, height: 3, background: 'var(--bg-600)', borderRadius: 2, margin: '0 auto 20px' }} />
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4, padding: '0 16px' }}>
                {visibleNav.filter(i => i !== null).map(item => {
                  const isActive = activeTab === item.id;
                  return (
                    <button key={item.id} onClick={() => handleNavClick(item.id)} style={{
                      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
                      padding: '14px 8px', borderRadius: 12, border: 'none', cursor: 'pointer',
                      background: isActive ? 'var(--yellow-bg)' : 'var(--bg-800)',
                      color: isActive ? 'var(--yellow)' : 'var(--text-muted)',
                    }}>
                      <i className={`ti ti-${item.icon}`} style={{ fontSize: 22 }} />
                      <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)' }}>{item.label}</span>
                    </button>
                  );
                })}
                <button onClick={handleLogout} style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
                  padding: '14px 8px', borderRadius: 12, border: 'none', cursor: 'pointer',
                  background: 'var(--bg-800)', color: 'var(--red)',
                }}>
                  <i className="ti ti-logout" style={{ fontSize: 22 }} />
                  <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)' }}>Logout</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── TABLET: collapsible sidebar ──────────────────────────────────────
  if (isTablet) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100dvh', background: 'var(--bg-950)', overflow: 'hidden' }}>
        {/* Tablet top bar */}
        <div style={{
          height: 52, background: 'var(--bg-900)', borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 16px', flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 28, height: 28, background: 'var(--yellow)', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                <rect x="2" y="2" width="5" height="5" rx="1" fill="#000"/>
                <rect x="9" y="2" width="5" height="5" rx="1" fill="#000"/>
                <rect x="2" y="9" width="5" height="5" rx="1" fill="#000"/>
                <rect x="9" y="9" width="5" height="5" rx="1" fill="#000" opacity="0.4"/>
              </svg>
            </div>
            <span style={{ fontSize: 15, fontWeight: 800 }}>Cello<span style={{ color: 'var(--yellow)' }}>SMP</span></span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={mobileChip}>
              <StatusDot status={serverStatus} />
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{serverStatus}</span>
            </div>
            <div style={mobileChip}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--yellow)' }}>{(serverStats.tps || 20).toFixed(1)} TPS</span>
            </div>
            <div style={mobileChip}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>{players.length}/20</span>
            </div>
            <div style={{
              padding: '3px 8px', borderRadius: 4, fontSize: 9,
              fontFamily: 'var(--font-mono)', fontWeight: 700, letterSpacing: '0.1em',
              color: roleBadge.color, background: roleBadge.bg,
            }}>{roleBadge.label}</div>
            <div style={{ ...mobileChip, cursor: 'pointer' }} onClick={handleLogout}>
              <div style={{ width: 20, height: 20, borderRadius: '50%', background: 'var(--yellow)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 8, fontWeight: 700, color: '#000' }}>
                {user?.username?.slice(0, 2).toUpperCase() || 'CS'}
              </div>
              <i className="ti ti-logout" style={{ fontSize: 11, color: 'var(--text-muted)' }} />
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          {/* Icon-only sidebar */}
          <nav style={{
            width: 52, background: 'var(--bg-900)', borderRight: '1px solid var(--border)',
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            padding: '10px 0', gap: 2, flexShrink: 0, overflowY: 'auto',
          }}>
            {visibleNav.map((item, i) => {
              if (!item) return <div key={`sep-${i}`} style={{ width: 28, height: 1, background: 'var(--border)', margin: '4px 0' }} />;
              const isActive = activeTab === item.id;
              return (
                <div key={item.id} style={{ position: 'relative' }}
                  onMouseEnter={() => setHovered(item.id)}
                  onMouseLeave={() => setHovered(null)}>
                  <button onClick={() => setActiveTab(item.id)} style={{
                    width: 40, height: 40, borderRadius: 8, border: 'none', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: isActive ? 'var(--yellow-bg)' : 'transparent',
                    color: isActive ? 'var(--yellow)' : 'var(--bg-500)',
                    borderLeft: isActive ? '2px solid var(--yellow)' : '2px solid transparent',
                  }}>
                    <i className={`ti ti-${item.icon}`} style={{ fontSize: 19 }} />
                  </button>
                  {hovered === item.id && (
                    <div style={{
                      position: 'absolute', left: '115%', top: '50%', transform: 'translateY(-50%)',
                      background: 'var(--bg-700)', border: '1px solid var(--border-em)', borderRadius: 6,
                      padding: '5px 10px', fontSize: 11, fontFamily: 'var(--font-mono)',
                      color: 'var(--text-primary)', whiteSpace: 'nowrap', zIndex: 100, pointerEvents: 'none',
                    }}>{item.label}</div>
                  )}
                </div>
              );
            })}
          </nav>
          <main style={{ flex: 1, overflowY: 'auto', padding: 16, WebkitOverflowScrolling: 'touch' }}>
            {children}
          </main>
        </div>
      </div>
    );
  }

  // ── DESKTOP: full sidebar ────────────────────────────────────────────
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100dvh', background: 'var(--bg-950)', overflow: 'hidden' }}>
      <div style={{
        height: 52, background: 'var(--bg-900)', borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 20px', flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 28, height: 28, background: 'var(--yellow)', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="2" y="2" width="5" height="5" rx="1" fill="#000"/>
              <rect x="9" y="2" width="5" height="5" rx="1" fill="#000"/>
              <rect x="2" y="9" width="5" height="5" rx="1" fill="#000"/>
              <rect x="9" y="9" width="5" height="5" rx="1" fill="#000" opacity="0.4"/>
            </svg>
          </div>
          <span style={{ fontSize: 15, fontWeight: 800, letterSpacing: '0.02em' }}>
            Cello<span style={{ color: 'var(--yellow)' }}>SMP</span>
          </span>
          <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>Panel</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {[
            { label: serverStatus, icon: null, dot: true },
            { label: `${players.length}/20`, icon: 'ti-users' },
            { label: `${(serverStats.tps || 20).toFixed(1)} TPS`, icon: 'ti-activity', color: 'var(--yellow)' },
            { label: `${Math.round(serverStats.cpu || 0)}%`, icon: 'ti-cpu', color: 'var(--blue)' },
          ].map(({ label, icon, dot, color }) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'var(--bg-800)', border: '1px solid var(--border)', borderRadius: 20, padding: '4px 10px' }}>
              {dot ? <StatusDot status={serverStatus} /> : <i className={`ti ${icon}`} style={{ fontSize: 12, color: color || 'var(--text-muted)' }} />}
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: color || 'var(--text-secondary)' }}>{label}</span>
            </div>
          ))}
          <div style={{ padding: '3px 8px', borderRadius: 4, fontSize: 9, fontFamily: 'var(--font-mono)', fontWeight: 700, letterSpacing: '0.1em', color: roleBadge.color, background: roleBadge.bg, border: `1px solid ${roleBadge.color}30` }}>
            {roleBadge.label}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--bg-800)', border: '1px solid var(--border)', borderRadius: 20, padding: '4px 10px', cursor: 'pointer' }} onClick={handleLogout} title="Logout">
            <div style={{ width: 22, height: 22, borderRadius: '50%', background: 'var(--yellow)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, fontWeight: 700, color: '#000', fontFamily: 'var(--font-mono)' }}>
              {user?.username?.slice(0, 2).toUpperCase() || 'CS'}
            </div>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-secondary)' }}>{user?.username}</span>
            <i className="ti ti-logout" style={{ fontSize: 12, color: 'var(--text-muted)' }} />
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <nav style={{ width: 52, background: 'var(--bg-900)', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '12px 0', gap: 2, flexShrink: 0 }}>
          {visibleNav.map((item, i) => {
            if (!item) return <div key={`sep-${i}`} style={{ width: 28, height: 1, background: 'var(--border)', margin: '4px 0' }} />;
            const isActive = activeTab === item.id;
            return (
              <div key={item.id} style={{ position: 'relative' }}
                onMouseEnter={() => setHovered(item.id)}
                onMouseLeave={() => setHovered(null)}>
                <button onClick={() => setActiveTab(item.id)} aria-label={item.label} style={{
                  width: 36, height: 36, borderRadius: 8, border: 'none', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: isActive ? 'var(--yellow-bg)' : hovered === item.id ? 'var(--bg-800)' : 'transparent',
                  color: isActive ? 'var(--yellow)' : hovered === item.id ? 'var(--gray-100)' : 'var(--bg-500)',
                  borderLeft: isActive ? '2px solid var(--yellow)' : '2px solid transparent',
                  transition: 'all 0.12s',
                }}>
                  <i className={`ti ti-${item.icon}`} style={{ fontSize: 18 }} aria-hidden />
                </button>
                {hovered === item.id && (
                  <div style={{ position: 'absolute', left: '110%', top: '50%', transform: 'translateY(-50%)', background: 'var(--bg-700)', border: '1px solid var(--border-em)', borderRadius: 6, padding: '5px 10px', fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)', whiteSpace: 'nowrap', zIndex: 100, pointerEvents: 'none' }}>
                    {item.label}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
        <main style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column' }}>
          {children}
        </main>
      </div>
    </div>
  );
}

const mobileChip = {
  display: 'flex', alignItems: 'center', gap: 4,
  background: 'var(--bg-800)', border: '1px solid var(--border)',
  borderRadius: 20, padding: '3px 8px',
};
