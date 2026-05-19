import React, { useEffect, useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import api from '../utils/api';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { Card, CardHeader, CardTitle, Badge, Btn, formatBytes } from '../components/UI';
import toast from 'react-hot-toast';

const WORLD_ENVIRONMENTS = {
  normal:  { label: 'Overworld',  color: '#4ade80', icon: 'tree' },
  nether:  { label: 'Nether',    color: '#f97316', icon: 'flame' },
  the_end: { label: 'The End',   color: '#a855f7', icon: 'stars' },
};

function WorldCard({ world, onDelete, onSetDefault, onDownload, isMobile }) {
  const [expanded, setExpanded] = useState(false);
  const env = WORLD_ENVIRONMENTS[world.environment] || { label: world.environment, color: '#94a3b8', icon: 'globe' };

  return (
    <Card style={{ overflow: 'hidden', transition: 'box-shadow 0.15s' }}>
      {/* Card header row */}
      <div
        style={{
          display: 'flex', alignItems: 'center', gap: 12,
          padding: isMobile ? '12px 14px' : '14px 18px',
          cursor: 'pointer', userSelect: 'none',
        }}
        onClick={() => setExpanded(e => !e)}
      >
        {/* World icon */}
        <div style={{
          width: isMobile ? 36 : 42, height: isMobile ? 36 : 42,
          borderRadius: 10, flexShrink: 0,
          background: `${env.color}18`,
          border: `1.5px solid ${env.color}40`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <i className={`ti ti-${env.icon}`} style={{ fontSize: isMobile ? 18 : 20, color: env.color }} />
        </div>

        {/* Info */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 700, fontSize: isMobile ? 13 : 14, fontFamily: 'var(--font-mono)' }}>
              {world.name}
            </span>
            {world.isDefault && (
              <span style={{
                fontSize: 9, fontFamily: 'var(--font-mono)', fontWeight: 700,
                letterSpacing: '0.08em', padding: '2px 7px', borderRadius: 3,
                color: 'var(--yellow)', background: 'var(--yellow-bg)',
                border: '1px solid var(--yellow)30',
              }}>DEFAULT</span>
            )}
            <span style={{
              fontSize: 9, fontFamily: 'var(--font-mono)', fontWeight: 700,
              letterSpacing: '0.08em', padding: '2px 7px', borderRadius: 3,
              color: env.color, background: `${env.color}18`,
            }}>{env.label}</span>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginTop: 2 }}>
            {formatBytes(world.size || 0)} · Seed: {world.seed ?? 'unknown'}
          </div>
        </div>

        {/* Expand chevron */}
        <i
          className={`ti ti-chevron-${expanded ? 'up' : 'down'}`}
          style={{ fontSize: 16, color: 'var(--text-muted)', flexShrink: 0 }}
        />
      </div>

      {/* Expanded actions */}
      {expanded && (
        <div style={{
          borderTop: '1px solid var(--border)',
          padding: isMobile ? '12px 14px' : '14px 18px',
          display: 'flex', flexWrap: 'wrap', gap: 8,
          background: 'var(--bg-900)',
          animation: 'slideIn 0.15s ease',
        }}>
          {!world.isDefault && (
            <Btn
              size="sm"
              variant="secondary"
              onClick={() => onSetDefault(world.name)}
              icon="star"
            >
              Set as Default
            </Btn>
          )}
          <Btn
            size="sm"
            variant="secondary"
            onClick={() => onDownload(world.name)}
            icon="download"
          >
            Download
          </Btn>
          {!world.isDefault && (
            <Btn
              size="sm"
              variant="danger"
              onClick={() => onDelete(world.name)}
              icon="trash"
            >
              Delete World
            </Btn>
          )}
          {world.isDefault && (
            <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', alignSelf: 'center' }}>
              <i className="ti ti-info-circle" style={{ marginRight: 4 }} />
              Cannot delete the active default world
            </span>
          )}
        </div>
      )}
    </Card>
  );
}

export default function Worlds() {
  const { isMobile } = useBreakpoint();
  const [worlds, setWorlds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [newWorldName, setNewWorldName] = useState('');
  const [newWorldSeed, setNewWorldSeed] = useState('');
  const [newWorldEnv, setNewWorldEnv] = useState('normal');
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/worlds');
      setWorlds(res.data || []);
    } catch {
      // Fallback mock data for development/demo
      setWorlds([
        { name: 'world',        environment: 'normal',  size: 524288000, seed: '123456789', isDefault: true  },
        { name: 'world_nether', environment: 'nether',  size: 104857600, seed: '123456789', isDefault: false },
        { name: 'world_the_end',environment: 'the_end', size: 52428800,  seed: '123456789', isDefault: false },
        { name: 'BedWars',      environment: 'normal',  size: 209715200, seed: '-987654321',isDefault: false },
        { name: 'OneBlock',     environment: 'normal',  size: 31457280,  seed: '42',        isDefault: false },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (name) => {
    if (!window.confirm(`Permanently delete world "${name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/worlds/${encodeURIComponent(name)}`);
      toast.success(`World "${name}" deleted`);
      setWorlds(w => w.filter(x => x.name !== name));
    } catch {
      toast.error('Failed to delete world');
    }
  };

  const handleSetDefault = async (name) => {
    try {
      await api.post(`/worlds/${encodeURIComponent(name)}/set-default`);
      toast.success(`"${name}" is now the default world. Restart required.`);
      setWorlds(w => w.map(x => ({ ...x, isDefault: x.name === name })));
    } catch {
      toast.error('Failed to set default world');
    }
  };

  const handleDownload = async (name) => {
    try {
      toast.success(`Preparing "${name}" for download…`);
      const res = await api.get(`/worlds/${encodeURIComponent(name)}/download`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url; a.download = `${name}.zip`; a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Download failed');
    }
  };

  const handleCreate = async () => {
    if (!newWorldName.trim()) { toast.error('World name is required'); return; }
    setCreating(true);
    try {
      const res = await api.post('/worlds/create', {
        name: newWorldName.trim(),
        seed: newWorldSeed.trim() || undefined,
        environment: newWorldEnv,
      });
      toast.success(`World "${newWorldName}" created! Restart to load it.`);
      setWorlds(w => [...w, res.data.world || {
        name: newWorldName.trim(), environment: newWorldEnv,
        size: 0, seed: newWorldSeed.trim() || 'random', isDefault: false,
      }]);
      setNewWorldName(''); setNewWorldSeed(''); setNewWorldEnv('normal');
      setShowCreateForm(false);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create world');
    } finally {
      setCreating(false);
    }
  };

  const onDrop = useCallback(async (files) => {
    const file = files[0];
    if (!file) return;
    if (!file.name.endsWith('.zip')) { toast.error('Only .zip world archives are supported'); return; }
    setUploading(true);
    const fd = new FormData();
    fd.append('world', file);
    try {
      await api.post('/worlds/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success(`World "${file.name}" uploaded! It will appear after a server restart.`);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'application/zip': ['.zip'] }, noClick: true, maxFiles: 1,
  });

  const filtered = worlds.filter(w =>
    w.name.toLowerCase().includes(search.toLowerCase())
  );

  const totalSize = worlds.reduce((s, w) => s + (w.size || 0), 0);

  const inputStyle = {
    background: 'var(--bg-700)', border: '1px solid var(--border-em)',
    borderRadius: 7, padding: '9px 12px', color: 'var(--text-primary)',
    fontFamily: 'var(--font-mono)', fontSize: 13, outline: 'none',
    transition: 'border-color 0.12s',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, animation: 'slideIn 0.2s ease' }}>

      {/* ── Stats row ── */}
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(4, 1fr)', gap: 12 }}>
        {[
          { label: 'Total Worlds',   value: worlds.length,                                      icon: 'world',    color: 'var(--yellow)' },
          { label: 'Total Size',     value: formatBytes(totalSize),                              icon: 'server',   color: 'var(--blue)' },
          { label: 'Default World',  value: worlds.find(w => w.isDefault)?.name || '—',         icon: 'star',     color: '#4ade80' },
          { label: 'Custom Worlds',  value: worlds.filter(w => !['world','world_nether','world_the_end'].includes(w.name)).length, icon: 'puzzle', color: '#f97316' },
        ].map(({ label, value, icon, color }) => (
          <Card key={label} style={{ padding: isMobile ? '12px 14px' : '16px 18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 36, height: 36, borderRadius: 8, background: `${color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <i className={`ti ti-${icon}`} style={{ fontSize: 16, color }} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: isMobile ? 14 : 16, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{value}</div>
                <div style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>{label}</div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* ── Upload drop zone ── */}
      <Card>
        <CardHeader>
          <CardTitle icon="upload">Upload World (.zip)</CardTitle>
        </CardHeader>
        <div style={{ padding: isMobile ? '12px 14px' : '14px 18px' }}>
          <div
            {...getRootProps()}
            style={{
              border: `2px dashed ${isDragActive ? 'var(--yellow)' : 'var(--border-em)'}`,
              borderRadius: 10, padding: isMobile ? '24px 16px' : '32px 24px',
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10,
              background: isDragActive ? 'var(--yellow-bg)' : 'var(--bg-800)',
              transition: 'all 0.15s', cursor: 'default',
              textAlign: 'center',
            }}
          >
            <input {...getInputProps()} />
            <div style={{ width: 48, height: 48, borderRadius: 12, background: isDragActive ? 'var(--yellow)20' : 'var(--bg-700)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <i className={`ti ti-${uploading ? 'loader' : 'file-zip'}`} style={{ fontSize: 22, color: isDragActive ? 'var(--yellow)' : 'var(--text-muted)', animation: uploading ? 'spin 1s linear infinite' : 'none' }} />
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: isDragActive ? 'var(--yellow)' : 'var(--text-secondary)' }}>
                {uploading ? 'Uploading…' : isDragActive ? 'Drop world here' : 'Drag & drop a world .zip here'}
              </div>
              <div style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginTop: 4 }}>
                Zip your world folder and drop it · replaces existing world with same name
              </div>
            </div>
            <label style={{
              marginTop: 4, padding: '7px 16px', borderRadius: 7,
              background: 'var(--bg-700)', border: '1px solid var(--border-em)',
              fontSize: 12, fontFamily: 'var(--font-mono)', cursor: 'pointer',
              color: 'var(--text-secondary)', display: 'inline-block',
            }}>
              <input type="file" accept=".zip" style={{ display: 'none' }} onChange={e => onDrop(Array.from(e.target.files))} />
              Browse file
            </label>
          </div>
        </div>
      </Card>

      {/* ── Create new world ── */}
      <Card>
        <CardHeader style={{ cursor: 'pointer' }} onClick={() => setShowCreateForm(f => !f)}>
          <CardTitle icon="plus">Create New World</CardTitle>
          <i className={`ti ti-chevron-${showCreateForm ? 'up' : 'down'}`} style={{ fontSize: 14, color: 'var(--text-muted)' }} />
        </CardHeader>
        {showCreateForm && (
          <div style={{
            padding: isMobile ? '12px 14px' : '14px 18px',
            borderTop: '1px solid var(--border)',
            display: 'flex', flexDirection: 'column', gap: 12,
            animation: 'slideIn 0.15s ease',
          }}>
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr 1fr', gap: 10 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <label style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>World Name *</label>
                <input
                  value={newWorldName}
                  onChange={e => setNewWorldName(e.target.value)}
                  placeholder="e.g. BedWars"
                  style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }}
                  onFocus={e => e.target.style.borderColor = 'var(--yellow)'}
                  onBlur={e => e.target.style.borderColor = 'var(--border-em)'}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <label style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>Seed (optional)</label>
                <input
                  value={newWorldSeed}
                  onChange={e => setNewWorldSeed(e.target.value)}
                  placeholder="Leave blank for random"
                  style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }}
                  onFocus={e => e.target.style.borderColor = 'var(--yellow)'}
                  onBlur={e => e.target.style.borderColor = 'var(--border-em)'}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <label style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>Environment</label>
                <select
                  value={newWorldEnv}
                  onChange={e => setNewWorldEnv(e.target.value)}
                  style={{ ...inputStyle, width: '100%', boxSizing: 'border-box', cursor: 'pointer' }}
                >
                  <option value="normal">Overworld (Normal)</option>
                  <option value="nether">Nether</option>
                  <option value="the_end">The End</option>
                </select>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <Btn variant="primary" icon={creating ? 'loader' : 'plus'} onClick={handleCreate} disabled={creating}>
                {creating ? 'Creating…' : 'Create World'}
              </Btn>
              <Btn variant="secondary" onClick={() => { setShowCreateForm(false); setNewWorldName(''); setNewWorldSeed(''); }}>
                Cancel
              </Btn>
            </div>
          </div>
        )}
      </Card>

      {/* ── World list ── */}
      <Card>
        <CardHeader>
          <CardTitle icon="world">Worlds ({worlds.length})</CardTitle>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ position: 'relative' }}>
              <i className="ti ti-search" style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', fontSize: 13, color: 'var(--text-muted)', pointerEvents: 'none' }} />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search worlds…"
                style={{
                  ...inputStyle,
                  paddingLeft: 30, width: isMobile ? 120 : 180,
                  fontSize: 12, padding: '6px 10px 6px 28px',
                }}
                onFocus={e => e.target.style.borderColor = 'var(--yellow)'}
                onBlur={e => e.target.style.borderColor = 'var(--border-em)'}
              />
            </div>
            <Btn variant="secondary" icon="refresh" size="sm" onClick={load}>
              {!isMobile && 'Refresh'}
            </Btn>
          </div>
        </CardHeader>

        <div style={{ padding: isMobile ? '8px 10px 10px' : '10px 14px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {loading ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 13 }}>
              <i className="ti ti-loader" style={{ fontSize: 20, animation: 'spin 1s linear infinite', display: 'block', marginBottom: 8 }} />
              Loading worlds…
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 13 }}>
              {search ? `No worlds matching "${search}"` : 'No worlds found'}
            </div>
          ) : (
            filtered.map(world => (
              <WorldCard
                key={world.name}
                world={world}
                onDelete={handleDelete}
                onSetDefault={handleSetDefault}
                onDownload={handleDownload}
                isMobile={isMobile}
              />
            ))
          )}
        </div>
      </Card>

      {/* ── Info banner ── */}
      <Card style={{ padding: isMobile ? '12px 14px' : '14px 18px' }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <i className="ti ti-info-circle" style={{ fontSize: 16, color: 'var(--yellow)', marginTop: 1, flexShrink: 0 }} />
          <div style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', lineHeight: 1.7 }}>
            <strong style={{ color: 'var(--text-secondary)' }}>Tip:</strong> Multi-world support requires a plugin like{' '}
            <span style={{ color: 'var(--yellow)' }}>Multiverse-Core</span> or{' '}
            <span style={{ color: 'var(--yellow)' }}>MyWorlds</span>.
            Uploaded worlds are extracted to the server root. Changes take effect after a server restart.
            The default world is set in <code style={{ background: 'var(--bg-700)', padding: '1px 5px', borderRadius: 3 }}>server.properties</code>.
          </div>
        </div>
      </Card>

    </div>
  );
}
