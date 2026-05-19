import React, { useState, useEffect } from 'react';
import { useStore } from '../store';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { Card, CardHeader, CardTitle, Btn, Badge } from '../components/UI';
import api from '../utils/api';
import toast from 'react-hot-toast';
const ROLE_COLORS = {
  owner: 'yellow',
  admin: 'blue',
  moderator: 'green',
};
export default function Users() {
  const user = useStore(s => s.user);
  const { isMobile } = useBreakpoint();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ username: '', password: '', email: '', role: 'moderator' });
  const [creating, setCreating] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const fetchUsers = async () => {
    try {
      const res = await api.get('/auth/users');
      setUsers(res.data);
    } catch {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleCreate = async () => {
    if (!form.username || !form.password) return toast.error('Username and password required');
    if (form.password.length < 8) return toast.error('Password must be at least 8 characters');
    setCreating(true);
    try {
      await api.post('/auth/register', form);
      toast.success(`User "${form.username}" created`);
      setForm({ username: '', password: '', email: '', role: 'moderator' });
      setShowForm(false);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create user');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (uid, uname) => {
    if (!window.confirm(`Delete user "${uname}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/auth/users/${uid}`);
      toast.success(`User "${uname}" deleted`);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete user');
    }
  };

  const inputStyle = {
    background: 'var(--bg-800)', border: '1px solid var(--border-em)', borderRadius: 8,
    padding: '9px 12px', color: 'var(--text-primary)', fontSize: 13,
    fontFamily: 'var(--font-mono)', outline: 'none', width: '100%', boxSizing: 'border-box',
  };
  const labelStyle = { fontSize: 10, fontFamily: 'var(--font-mono)', letterSpacing: '0.1em', color: 'var(--text-muted)', marginBottom: 4, display: 'block' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, animation: 'slideIn 0.2s ease' }}>
      <Card>
        <CardHeader>
          <CardTitle icon="users-cog">user management</CardTitle>
          <Btn icon="user-plus" variant="primary" onClick={() => setShowForm(v => !v)}>
            {showForm ? 'cancel' : 'new user'}
          </Btn>
        </CardHeader>

        {showForm && (
          <div style={{ padding: '16px', borderBottom: '1px solid var(--border)', background: 'var(--bg-800)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 12, marginBottom: 12 }}>
              <div>
                <label style={labelStyle}>USERNAME</label>
                <input style={inputStyle} value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} placeholder="username" />
              </div>
              <div>
                <label style={labelStyle}>PASSWORD</label>
                <input style={inputStyle} type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} placeholder="min 8 chars" />
              </div>
              <div>
                <label style={labelStyle}>EMAIL (optional)</label>
                <input style={inputStyle} value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="user@example.com" />
              </div>
              <div>
                <label style={labelStyle}>ROLE</label>
                <select style={{ ...inputStyle, cursor: 'pointer' }} value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
                  <option value="moderator">moderator</option>
                  <option value="admin">admin</option>
                  <option value="owner">owner</option>
                </select>
              </div>
            </div>
            <Btn icon="user-plus" variant="primary" onClick={handleCreate} disabled={creating}>
              {creating ? 'creating...' : 'create user'}
            </Btn>
          </div>
        )}

        {loading ? (
          <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 12 }}>Loading users...</div>
        ) : (
          <div>
            {/* Header row */}
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 80px' : '1fr 120px 140px 80px', padding: '8px 16px', borderBottom: '1px solid var(--border)' }}>
              {['USERNAME', 'ROLE', 'EMAIL', ''].map(h => (
                <span key={h} style={{ fontSize: 10, fontFamily: 'var(--font-mono)', letterSpacing: '0.1em', color: 'var(--text-muted)' }}>{h}</span>
              ))}
            </div>
            {users.map(u => (
              <div key={u.id} style={{
                display: 'grid', gridTemplateColumns: isMobile ? '1fr 80px' : '1fr 120px 140px 80px',
                padding: '12px 16px', borderBottom: '1px solid var(--border)',
                alignItems: 'center',
                background: u.id === user?.id ? 'var(--yellow-bg)' : 'transparent',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: '50%', background: 'var(--yellow)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 10, fontWeight: 700, color: '#000', fontFamily: 'var(--font-mono)',
                  }}>
                    {u.username.slice(0, 2).toUpperCase()}
                  </div>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>
                    {u.username}
                    {u.id === user?.id && <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--yellow)', marginLeft: 6 }}>(you)</span>}
                  </span>
                </div>
                <Badge color={ROLE_COLORS[u.role] || 'gray'}>{u.role}</Badge>
                <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>{u.email || '—'}</span>
                <div>
                  {u.id !== user?.id && (
                    <Btn icon="trash" variant="danger" onClick={() => handleDelete(u.id, u.username)}>
                      delete
                    </Btn>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div style={{ padding: '10px 14px', background: 'var(--bg-800)', border: '1px solid var(--border)', borderRadius: 8, display: 'flex', gap: 8, alignItems: 'flex-start' }}>
        <i className="ti ti-info-circle" style={{ fontSize: 14, color: 'var(--yellow)', marginTop: 1 }} />
        <div style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', lineHeight: 1.6 }}>
          <strong style={{ color: 'var(--text-secondary)' }}>owner</strong> — Full access including user management and server kill.<br />
          <strong style={{ color: 'var(--text-secondary)' }}>admin</strong> — Full management except kill and user management.<br />
          <strong style={{ color: 'var(--text-secondary)' }}>moderator</strong> — Player actions only (kick, ban, op). No server controls or file access.
        </div>
      </div>
    </div>
  );
}
