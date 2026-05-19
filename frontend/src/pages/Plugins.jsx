import React, { useEffect, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import api from '../utils/api';
import { Card, CardHeader, CardTitle, Badge, Btn, formatBytes } from '../components/UI';
import toast from 'react-hot-toast';

export default function Plugins() {
  const [plugins, setPlugins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/plugins');
      setPlugins(res.data);
    } catch { toast.error('Failed to load plugins'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const deletePlugin = async (file) => {
    if (!window.confirm(`Delete ${file}?`)) return;
    try {
      await api.delete(`/plugins/${encodeURIComponent(file)}`);
      toast.success('Plugin deleted. Restart server to apply.');
      load();
    } catch { toast.error('Delete failed'); }
  };

  const onDrop = async (files) => {
    const formData = new FormData();
    files.forEach(f => formData.append('plugin', f));
    for (const file of files) {
      const fd = new FormData();
      fd.append('plugin', file);
      try {
        await api.post('/plugins/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        toast.success(`${file.name} uploaded! Restart to activate.`);
      } catch (err) {
        toast.error(err.response?.data?.error || `Failed: ${file.name}`);
      }
    }
    load();
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'application/java-archive': ['.jar'] }, noClick: true
  });

  const filtered = plugins.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.description?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, animation: 'slideIn 0.2s ease' }}>
      {/* Toolbar */}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <i className="ti ti-search" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 14, color: 'var(--text-muted)' }} aria-hidden />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search plugins..."
            style={{
              width: '100%', background: 'var(--bg-800)', border: '1px solid var(--border-em)',
              borderRadius: 8, padding: '9px 12px 9px 36px', color: 'var(--text-primary)',
              fontFamily: 'var(--font-mono)', fontSize: 12, outline: 'none'
            }} />
        </div>
        <Btn size="sm" icon="refresh" variant="ghost" onClick={load}>refresh</Btn>
      </div>

      {/* Upload drop zone */}
      <div {...getRootProps()} style={{
        border: `2px dashed ${isDragActive ? 'var(--yellow)' : 'var(--border-em)'}`,
        borderRadius: 10, padding: '20px', textAlign: 'center',
        background: isDragActive ? 'var(--yellow-bg)' : 'var(--bg-800)',
        transition: 'all 0.15s', cursor: 'pointer'
      }}>
        <input {...getInputProps()} />
        <i className="ti ti-upload" style={{ fontSize: 24, color: isDragActive ? 'var(--yellow)' : 'var(--text-muted)', marginBottom: 6, display: 'block' }} aria-hidden />
        <p style={{ fontSize: 13, fontFamily: 'var(--font-mono)', color: isDragActive ? 'var(--yellow)' : 'var(--text-muted)' }}>
          {isDragActive ? 'Drop .jar to upload' : 'Drag & drop .jar files here, or click to select'}
        </p>
        <label style={{ cursor: 'pointer' }}>
          <input type="file" accept=".jar" multiple style={{ display: 'none' }} onChange={e => onDrop(Array.from(e.target.files))} />
        </label>
      </div>

      {/* Plugin list */}
      <Card>
        <CardHeader>
          <CardTitle icon="puzzle">installed plugins</CardTitle>
          <Badge color="gray">{plugins.length} plugins</Badge>
        </CardHeader>

        {loading ? (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 13 }}>Loading...</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 13 }}>No plugins found</div>
        ) : filtered.map(plugin => (
          <div key={plugin.file} style={{
            display: 'flex', alignItems: 'center', gap: 14, padding: '12px 16px',
            borderBottom: '1px solid var(--border)'
          }}>
            <div style={{
              width: 36, height: 36, background: 'var(--bg-700)', borderRadius: 8,
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <i className="ti ti-puzzle" style={{ fontSize: 16, color: 'var(--blue)' }} aria-hidden />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                {plugin.name}
                <Badge color={plugin.enabled ? 'green' : 'gray'}>v{plugin.version}</Badge>
                {plugin.enabled ? <Badge color="green">enabled</Badge> : <Badge color="gray">disabled</Badge>}
              </div>
              {plugin.description && (
                <div style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginTop: 2 }}>
                  {plugin.description}
                </div>
              )}
              {plugin.authors?.length > 0 && (
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                  by {plugin.authors.join(', ')}
                </div>
              )}
            </div>
            <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
              <Btn size="sm" icon="trash" variant="danger" onClick={() => deletePlugin(plugin.file)}>delete</Btn>
            </div>
          </div>
        ))}
      </Card>

      <Card>
        <CardHeader><CardTitle icon="info-circle">note</CardTitle></CardHeader>
        <div style={{ padding: 16, fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', lineHeight: 1.7 }}>
          Plugin changes require a server restart to take effect.<br />
          Future: Direct install from Modrinth & Hangar API is planned for Phase 3.
        </div>
      </Card>
    </div>
  );
}
