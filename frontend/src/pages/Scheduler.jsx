import React, { useEffect, useState } from 'react';
import api from '../utils/api';
import { Card, CardHeader, CardTitle, Badge, Btn } from '../components/UI';
import toast from 'react-hot-toast';

const CRON_PRESETS = [
  { label: 'Every minute', value: '* * * * *' },
  { label: 'Every 15 min', value: '*/15 * * * *' },
  { label: 'Every 30 min', value: '*/30 * * * *' },
  { label: 'Every hour', value: '0 * * * *' },
  { label: 'Every 6 hours', value: '0 */6 * * *' },
  { label: 'Daily 6am', value: '0 6 * * *' },
  { label: 'Daily midnight', value: '0 0 * * *' },
  { label: 'On restart', value: '@reboot' },
];

export default function Scheduler() {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: '', cron: '0 6 * * *', action: 'restart', command: '' });

  const load = async () => {
    setLoading(true);
    try { const res = await api.get('/scheduler'); setSchedules(res.data); }
    catch { toast.error('Failed to load schedules'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const toggle = async (id) => {
    try {
      const res = await api.patch(`/scheduler/${id}/toggle`);
      setSchedules(s => s.map(x => x.id === id ? res.data : x));
      toast.success(`Schedule ${res.data.enabled ? 'enabled' : 'disabled'}`);
    } catch { toast.error('Toggle failed'); }
  };

  const deleteSchedule = async (id) => {
    if (!window.confirm('Delete this schedule?')) return;
    try {
      await api.delete(`/scheduler/${id}`);
      setSchedules(s => s.filter(x => x.id !== id));
      toast.success('Deleted');
    } catch { toast.error('Delete failed'); }
  };

  const create = async () => {
    if (!form.name || !form.cron || !form.action) return toast.error('Fill all required fields');
    try {
      const res = await api.post('/scheduler', form);
      setSchedules(s => [...s, res.data]);
      setShowCreate(false);
      setForm({ name: '', cron: '0 6 * * *', action: 'restart', command: '' });
      toast.success('Schedule created!');
    } catch (err) { toast.error(err.response?.data?.error || 'Create failed'); }
  };

  const ACTION_COLORS = { restart: 'yellow', stop: 'red', backup: 'blue', command: 'green' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, animation: 'slideIn 0.2s ease' }}>
      <div style={{ display: 'flex', gap: 10 }}>
        <Btn icon="plus" variant="primary" onClick={() => setShowCreate(v => !v)}>new schedule</Btn>
        <Btn icon="refresh" variant="ghost" onClick={load}>refresh</Btn>
      </div>

      {/* Create form */}
      {showCreate && (
        <Card>
          <CardHeader><CardTitle icon="plus">create schedule</CardTitle></CardHeader>
          <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', letterSpacing: '0.08em', display: 'block', marginBottom: 4 }}>NAME</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Daily Restart"
                  style={{ width: '100%', background: 'var(--bg-700)', border: '1px solid var(--border-em)', borderRadius: 7, padding: '9px 12px', color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', fontSize: 13, outline: 'none' }} />
              </div>
              <div>
                <label style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', letterSpacing: '0.08em', display: 'block', marginBottom: 4 }}>ACTION</label>
                <select value={form.action} onChange={e => setForm(f => ({ ...f, action: e.target.value }))}
                  style={{ width: '100%', background: 'var(--bg-700)', border: '1px solid var(--border-em)', borderRadius: 7, padding: '9px 12px', color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', fontSize: 13, outline: 'none' }}>
                  <option value="restart">Restart server</option>
                  <option value="stop">Stop server</option>
                  <option value="backup">Create backup</option>
                  <option value="command">Run command</option>
                </select>
              </div>
            </div>

            <div>
              <label style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', letterSpacing: '0.08em', display: 'block', marginBottom: 4 }}>CRON EXPRESSION</label>
              <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                <input value={form.cron} onChange={e => setForm(f => ({ ...f, cron: e.target.value }))} placeholder="0 6 * * *"
                  style={{ flex: 1, background: 'var(--bg-700)', border: '1px solid var(--border-em)', borderRadius: 7, padding: '9px 12px', color: 'var(--yellow)', fontFamily: 'var(--font-mono)', fontSize: 13, outline: 'none' }} />
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {CRON_PRESETS.map(p => (
                  <button key={p.value} onClick={() => setForm(f => ({ ...f, cron: p.value }))}
                    style={{
                      background: form.cron === p.value ? 'var(--yellow-bg)' : 'var(--bg-700)',
                      border: `1px solid ${form.cron === p.value ? 'var(--yellow-border)' : 'var(--border)'}`,
                      borderRadius: 5, padding: '4px 10px', fontSize: 11,
                      fontFamily: 'var(--font-mono)', color: form.cron === p.value ? 'var(--yellow)' : 'var(--text-secondary)',
                      cursor: 'pointer'
                    }}>
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {form.action === 'command' && (
              <div>
                <label style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', letterSpacing: '0.08em', display: 'block', marginBottom: 4 }}>COMMAND</label>
                <input value={form.command} onChange={e => setForm(f => ({ ...f, command: e.target.value }))} placeholder="say Server restart in 5 minutes!"
                  style={{ width: '100%', background: 'var(--bg-700)', border: '1px solid var(--border-em)', borderRadius: 7, padding: '9px 12px', color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', fontSize: 13, outline: 'none' }} />
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <Btn variant="ghost" onClick={() => setShowCreate(false)}>cancel</Btn>
              <Btn variant="primary" icon="plus" onClick={create}>create schedule</Btn>
            </div>
          </div>
        </Card>
      )}

      {/* Schedules list */}
      <Card>
        <CardHeader>
          <CardTitle icon="clock">active schedules</CardTitle>
          <Badge color="gray">{schedules.length}</Badge>
        </CardHeader>

        {loading ? (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 13 }}>Loading...</div>
        ) : schedules.length === 0 ? (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 13 }}>No schedules configured</div>
        ) : schedules.map(s => (
          <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
            <div style={{
              width: 36, height: 36, background: s.enabled ? 'var(--yellow-bg)' : 'var(--bg-700)',
              borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <i className="ti ti-clock" style={{ fontSize: 16, color: s.enabled ? 'var(--yellow)' : 'var(--gray-400)' }} aria-hidden />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                {s.name}
                <Badge color={ACTION_COLORS[s.action] || 'gray'}>{s.action}</Badge>
                {!s.enabled && <Badge color="gray">disabled</Badge>}
              </div>
              <div style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginTop: 3, display: 'flex', gap: 12 }}>
                <span style={{ color: 'var(--yellow)' }}>{s.cron}</span>
                {s.command && <span>{s.command}</span>}
                {s.lastRun && <span>last: {new Date(s.lastRun).toLocaleString()}</span>}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <Btn size="sm" icon={s.enabled ? 'player-pause' : 'player-play'} variant={s.enabled ? 'default' : 'primary'}
                onClick={() => toggle(s.id)}>
                {s.enabled ? 'disable' : 'enable'}
              </Btn>
              <Btn size="sm" icon="trash" variant="danger" onClick={() => deleteSchedule(s.id)}>delete</Btn>
            </div>
          </div>
        ))}
      </Card>

      {/* Cron reference */}
      <Card>
        <CardHeader><CardTitle icon="info-circle">cron reference</CardTitle></CardHeader>
        <div style={{ padding: 16, fontFamily: 'var(--font-mono)', fontSize: 12 }}>
          <div style={{ color: 'var(--yellow)', marginBottom: 8 }}>* * * * *</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8, color: 'var(--text-muted)' }}>
            {['minute (0-59)', 'hour (0-23)', 'day (1-31)', 'month (1-12)', 'weekday (0-7)'].map((l, i) => (
              <div key={i} style={{ textAlign: 'center', padding: '6px 8px', background: 'var(--bg-700)', borderRadius: 6 }}>{l}</div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}
