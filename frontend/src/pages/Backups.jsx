import React, { useEffect, useState } from 'react';
import api from '../utils/api';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { Card, CardHeader, CardTitle, Badge, Btn, formatBytes } from '../components/UI';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';

export default function Backups() {
  const { isMobile } = useBreakpoint();
  const [backups, setBackups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [backupName, setBackupName] = useState('');

  const load = async () => {
    setLoading(true);
    try { const res = await api.get('/backups'); setBackups(res.data); }
    catch { toast.error('Failed to load backups'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const createBackup = async () => {
    setCreating(true);
    try {
      const res = await api.post('/backups/create', { name: backupName || undefined });
      toast.success('Backup started!');
      setBackupName('');
      setBackups(b => [res.data.backup, ...b]);
      setTimeout(load, 3000);
    } catch { toast.error('Backup failed'); }
    finally { setCreating(false); }
  };

  const deleteBackup = async (id, name) => {
    if (!window.confirm(`Delete backup "${name}"?`)) return;
    try {
      await api.delete(`/backups/${id}`);
      toast.success('Backup deleted');
      setBackups(b => b.filter(x => x.id !== id));
    } catch { toast.error('Delete failed'); }
  };

  const totalSize = backups.reduce((sum, b) => sum + (b.size || 0), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, animation: 'slideIn 0.2s ease' }}>
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr 1fr', gap: 12 }}>
        {[
          { label: 'Total Backups', value: backups.length, icon: 'database' },
          { label: 'Total Size', value: formatBytes(totalSize), icon: 'server' },
          { label: 'Latest', value: backups[0] ? formatDistanceToNow(new Date(backups[0].created), { addSuffix: true }) : 'Never', icon: 'clock' },
        ].map(({ label, value, icon }) => (
          <Card key={label} style={{ padding: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 36, height: 36, background: 'var(--yellow-bg)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <i className={`ti ti-${icon}`} style={{ fontSize: 16, color: 'var(--yellow)' }} aria-hidden />
              </div>
              <div>
                <div style={{ fontSize: 18, fontWeight: 800 }}>{value}</div>
                <div style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>{label}</div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Create backup */}
      <Card>
        <CardHeader><CardTitle icon="plus">create backup</CardTitle></CardHeader>
        <div style={{ padding: 16, display: 'flex', gap: 10 }}>
          <input
            value={backupName}
            onChange={e => setBackupName(e.target.value)}
            placeholder="Backup name (optional)"
            onKeyDown={e => e.key === 'Enter' && createBackup()}
            style={{
              flex: 1, background: 'var(--bg-700)', border: '1px solid var(--border-em)',
              borderRadius: 7, padding: '9px 12px', color: 'var(--text-primary)',
              fontFamily: 'var(--font-mono)', fontSize: 13, outline: 'none'
            }}
          />
          <Btn icon="database" variant="primary" onClick={createBackup} disabled={creating}>
            {creating ? 'Creating...' : 'Create Backup'}
          </Btn>
        </div>
      </Card>

      {/* Backups list */}
      <Card>
        <CardHeader>
          <CardTitle icon="database">backup history</CardTitle>
          <Badge color="gray">{backups.length} backups</Badge>
        </CardHeader>

        {loading ? (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 13 }}>Loading...</div>
        ) : backups.length === 0 ? (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 13 }}>No backups yet</div>
        ) : backups.map(backup => (
          <div key={backup.id} style={{
            display: 'flex', alignItems: 'center', gap: 14, padding: '12px 16px',
            borderBottom: '1px solid var(--border)'
          }}>
            <div style={{
              width: 36, height: 36, background: 'var(--bg-700)', borderRadius: 8,
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <i className={`ti ti-${backup.status === 'running' ? 'loader' : 'database'}`}
                style={{ fontSize: 16, color: backup.status === 'running' ? 'var(--yellow)' : 'var(--blue)',
                  animation: backup.status === 'running' ? 'spin 1s linear infinite' : 'none' }} aria-hidden />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                {backup.name}
                <Badge color={backup.type === 'manual' ? 'blue' : 'gray'}>{backup.type}</Badge>
                <Badge color={backup.status === 'complete' ? 'green' : backup.status === 'running' ? 'yellow' : 'red'}>
                  {backup.status}
                </Badge>
              </div>
              <div style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginTop: 3 }}>
                {formatDistanceToNow(new Date(backup.created), { addSuffix: true })} · {formatBytes(backup.size || 0)}
              </div>
            </div>
            <Btn size="sm" icon="trash" variant="danger" onClick={() => deleteBackup(backup.id, backup.name)}>delete</Btn>
          </div>
        ))}
      </Card>
    </div>
  );
}
