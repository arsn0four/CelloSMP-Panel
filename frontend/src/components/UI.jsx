import React from 'react';

export function Card({ children, style, className }) {
  return (
    <div style={{
      background: 'var(--bg-800)', border: '1px solid var(--border)',
      borderRadius: 10, overflow: 'hidden', ...style
    }} className={className}>
      {children}
    </div>
  );
}

export function CardHeader({ children, style }) {
  return (
    <div style={{
      padding: '11px 16px', borderBottom: '1px solid var(--border)',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      ...style
    }}>
      {children}
    </div>
  );
}

export function CardTitle({ icon, children }) {
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11,
      fontFamily: 'var(--font-mono)', letterSpacing: '0.08em', color: 'var(--text-secondary)',
      textTransform: 'uppercase' }}>
      {icon && <i className={`ti ti-${icon}`} style={{ fontSize: 14, color: 'var(--yellow)' }} aria-hidden />}
      {children}
    </span>
  );
}

export function StatusDot({ status }) {
  const colors = { online: 'var(--green)', offline: 'var(--gray-400)', starting: 'var(--yellow)', stopping: 'var(--orange)', crashed: 'var(--red)' };
  return (
    <span style={{
      display: 'inline-block', width: 7, height: 7, borderRadius: '50%',
      background: colors[status] || 'var(--gray-400)',
      boxShadow: status === 'online' ? '0 0 6px var(--green)' : 'none',
      animation: ['online','starting','stopping'].includes(status) ? 'pulse 2s infinite' : 'none'
    }} />
  );
}

export function Badge({ children, color = 'gray' }) {
  const colors = {
    green: { bg: 'rgba(74,222,128,0.12)', color: 'var(--green)' },
    red: { bg: 'rgba(248,113,113,0.12)', color: 'var(--red)' },
    yellow: { bg: 'var(--yellow-bg)', color: 'var(--yellow)' },
    blue: { bg: 'rgba(96,165,250,0.12)', color: 'var(--blue)' },
    gray: { bg: 'var(--bg-700)', color: 'var(--text-secondary)' },
  };
  const c = colors[color] || colors.gray;
  return (
    <span style={{
      ...c, fontSize: 10, fontFamily: 'var(--font-mono)', padding: '3px 8px',
      borderRadius: 4, letterSpacing: '0.06em', display: 'inline-flex', alignItems: 'center', gap: 4
    }}>
      {children}
    </span>
  );
}

export function StatCard({ label, value, sub, accent = 'yellow' }) {
  const accents = { yellow: 'var(--yellow)', green: 'var(--green)', blue: 'var(--blue)', gray: 'var(--bg-500)' };
  return (
    <div style={{
      background: 'var(--bg-800)', border: '1px solid var(--border)', borderRadius: 10,
      padding: '14px 16px', position: 'relative', overflow: 'hidden'
    }}>
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: accents[accent] || accents.yellow }} />
      <div style={{ fontSize: 10, fontFamily: 'var(--font-mono)', letterSpacing: '0.08em', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 800, lineHeight: 1, marginBottom: 4 }}>{value}</div>
      {sub && <div style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>{sub}</div>}
    </div>
  );
}

export function Btn({ children, onClick, variant = 'default', size = 'md', disabled, style, icon }) {
  const variants = {
    default: { background: 'var(--bg-700)', border: '1px solid var(--border-em)', color: 'var(--text-secondary)' },
    primary: { background: 'var(--yellow-bg)', border: '1px solid var(--yellow-border)', color: 'var(--yellow)' },
    danger: { background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.2)', color: 'var(--red)' },
    ghost: { background: 'transparent', border: '1px solid var(--border)', color: 'var(--text-secondary)' },
    solid: { background: 'var(--yellow)', border: 'none', color: '#000' },
  };
  const sizes = {
    sm: { padding: '5px 10px', fontSize: 11 },
    md: { padding: '8px 14px', fontSize: 12 },
    lg: { padding: '11px 20px', fontSize: 13 },
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        ...variants[variant], ...sizes[size],
        borderRadius: 7, cursor: disabled ? 'not-allowed' : 'pointer',
        fontFamily: 'var(--font-mono)', letterSpacing: '0.04em',
        display: 'inline-flex', alignItems: 'center', gap: 6,
        opacity: disabled ? 0.5 : 1, transition: 'all 0.15s',
        fontWeight: 500, whiteSpace: 'nowrap',
        ...style
      }}
    >
      {icon && <i className={`ti ti-${icon}`} style={{ fontSize: size === 'sm' ? 13 : 15 }} aria-hidden />}
      {children}
    </button>
  );
}

export function ResourceBar({ label, value, max, unit = '%', color = 'var(--yellow)' }) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 16px', borderBottom: '1px solid var(--border)' }}>
      <span style={{ width: 44, fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)', flexShrink: 0 }}>{label}</span>
      <div style={{ flex: 1, height: 4, background: 'var(--bg-700)', borderRadius: 2, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 2, transition: 'width 0.5s ease' }} />
      </div>
      <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)', width: 52, textAlign: 'right', flexShrink: 0 }}>
        {typeof value === 'number' ? (Number.isInteger(value) ? value : value.toFixed(1)) : value}{unit}
      </span>
    </div>
  );
}

export function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

export function formatUptime(ms) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60) % 60;
  const h = Math.floor(s / 3600) % 24;
  const d = Math.floor(s / 86400);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m ${s % 60}s`;
}
