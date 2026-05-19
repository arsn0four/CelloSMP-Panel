import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { useStore } from '../store';
import toast from 'react-hot-toast';

export default function Login() {
  const [form, setForm] = useState({ username: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const setToken = useStore(s => s.setToken);
  const setUser = useStore(s => s.setUser);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/login', form);
      setToken(res.data.token);
      setUser(res.data.user);
      toast.success(`Welcome, ${res.data.user.username}!`);
      navigate('/panel');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Login failed');
    } finally { setLoading(false); }
  };

  return (
    <div style={{
      minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg-950)',
      backgroundImage: 'radial-gradient(ellipse at 50% 0%, rgba(245,197,24,0.07) 0%, transparent 65%)',
      padding: '16px',
    }}>
      {/* Back to home */}
      <button onClick={() => navigate('/')} style={{
        position: 'fixed', top: 16, left: 16, display: 'flex', alignItems: 'center', gap: 6,
        background: 'var(--bg-800)', border: '1px solid var(--border)', borderRadius: 8,
        padding: '7px 12px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 12, cursor: 'pointer',
      }}>
        <i className="ti ti-arrow-left" style={{ fontSize: 13 }}/>
        Home
      </button>

      <div style={{
        width: '100%', maxWidth: 400,
        background: 'var(--bg-900)', border: '1px solid var(--border-em)',
        borderRadius: 16, padding: 'clamp(24px, 5vw, 44px) clamp(20px, 5vw, 40px)',
        textAlign: 'center',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 8 }}>
          <div style={{ width: 36, height: 36, background: 'var(--yellow)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="20" height="20" viewBox="0 0 16 16" fill="none">
              <rect x="2" y="2" width="5" height="5" rx="1" fill="#000"/>
              <rect x="9" y="2" width="5" height="5" rx="1" fill="#000"/>
              <rect x="2" y="9" width="5" height="5" rx="1" fill="#000"/>
              <rect x="9" y="9" width="5" height="5" rx="1" fill="#000" opacity="0.4"/>
            </svg>
          </div>
          <span style={{ fontSize: 22, fontWeight: 800, letterSpacing: '0.02em' }}>
            Cello<span style={{ color: 'var(--yellow)' }}>SMP</span>
          </span>
        </div>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', letterSpacing: '0.08em', marginBottom: 32 }}>
          STAFF CONTROL PANEL
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16, textAlign: 'left' }}>
          <div>
            <label style={{ display: 'block', fontSize: 10, fontFamily: 'var(--font-mono)', letterSpacing: '0.1em', color: 'var(--text-muted)', marginBottom: 6 }}>USERNAME</label>
            <input
              type="text" placeholder="admin" value={form.username}
              onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
              autoComplete="username" required
              style={{
                width: '100%', boxSizing: 'border-box',
                background: 'var(--bg-800)', border: '1px solid var(--border-em)', borderRadius: 8,
                padding: '12px 14px', color: 'var(--text-primary)', fontSize: 15,
                fontFamily: 'var(--font-mono)', outline: 'none',
              }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 10, fontFamily: 'var(--font-mono)', letterSpacing: '0.1em', color: 'var(--text-muted)', marginBottom: 6 }}>PASSWORD</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPw ? 'text' : 'password'} placeholder="••••••••" value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                autoComplete="current-password" required
                style={{
                  width: '100%', boxSizing: 'border-box',
                  background: 'var(--bg-800)', border: '1px solid var(--border-em)', borderRadius: 8,
                  padding: '12px 44px 12px 14px', color: 'var(--text-primary)', fontSize: 15,
                  fontFamily: 'var(--font-mono)', outline: 'none',
                }}
              />
              <button type="button" onClick={() => setShowPw(v => !v)} style={{
                position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4,
              }}>
                <i className={`ti ti-eye${showPw ? '-off' : ''}`} style={{ fontSize: 16 }}/>
              </button>
            </div>
          </div>
          <button
            type="submit" disabled={loading}
            style={{
              marginTop: 4, padding: '13px', background: 'var(--yellow)', border: 'none',
              borderRadius: 8, color: '#000', fontWeight: 700, fontSize: 15,
              fontFamily: 'var(--font-display)', cursor: loading ? 'not-allowed' : 'pointer',
              letterSpacing: '0.02em', opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
