import React, { useState, useEffect, useCallback } from 'react';
import Editor from '@monaco-editor/react';
import { useDropzone } from 'react-dropzone';
import api from '../utils/api';
import { Card, CardHeader, CardTitle, Btn, formatBytes } from '../components/UI';
import toast from 'react-hot-toast';

const FILE_ICONS = {
  dir:        { icon: 'folder', color: 'var(--yellow)' },
  '.jar':     { icon: 'package', color: 'var(--blue)' },
  '.yml':     { icon: 'file-code', color: 'var(--green)' },
  '.yaml':    { icon: 'file-code', color: 'var(--green)' },
  '.json':    { icon: 'braces', color: 'var(--orange)' },
  '.properties': { icon: 'settings', color: 'var(--gray-300)' },
  '.txt':     { icon: 'file-text', color: 'var(--gray-300)' },
  '.log':     { icon: 'file-analytics', color: 'var(--gray-400)' },
  '.gz':      { icon: 'file-zip', color: 'var(--gray-400)' },
  '.sh':      { icon: 'terminal-2', color: 'var(--green)' },
};

function getFileIcon(name, type) {
  if (type === 'dir') return FILE_ICONS.dir;
  const ext = name.slice(name.lastIndexOf('.')).toLowerCase();
  return FILE_ICONS[ext] || { icon: 'file', color: 'var(--gray-400)' };
}

function getMonacoLang(name) {
  const ext = name.slice(name.lastIndexOf('.')).toLowerCase();
  const map = { '.yml': 'yaml', '.yaml': 'yaml', '.json': 'json', '.properties': 'ini', '.txt': 'plaintext', '.log': 'plaintext', '.sh': 'shell', '.toml': 'ini', '.cfg': 'ini' };
  return map[ext] || 'plaintext';
}

export default function Files() {
  const [path, setPath] = useState('');
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editFile, setEditFile] = useState(null); // { path, name, content }
  const [editContent, setEditContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [showNewFolder, setShowNewFolder] = useState(false);

  const breadcrumbs = ['root', ...path.split('/').filter(Boolean)];

  const loadFiles = useCallback(async (p = path) => {
    setLoading(true);
    try {
      const res = await api.get('/files/list', { params: { path: p } });
      setFiles(res.data);
    } catch (err) {
      toast.error('Failed to load files');
    } finally {
      setLoading(false);
    }
  }, [path]);

  useEffect(() => { loadFiles(); }, [path]);

  const navigate = (name) => {
    setPath(p => p ? `${p}/${name}` : name);
  };

  const navigateTo = (idx) => {
    if (idx === 0) { setPath(''); return; }
    const parts = path.split('/').filter(Boolean);
    setPath(parts.slice(0, idx).join('/'));
  };

  const openFile = async (file) => {
    const filePath = path ? `${path}/${file.name}` : file.name;
    try {
      const res = await api.get('/files/read', { params: { path: filePath } });
      setEditFile({ path: filePath, name: file.name });
      setEditContent(res.data.content);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Cannot open file');
    }
  };

  const saveFile = async () => {
    if (!editFile) return;
    setSaving(true);
    try {
      await api.post('/files/write', { filePath: editFile.path, content: editContent });
      toast.success('File saved!');
    } catch (err) {
      toast.error('Save failed');
    } finally {
      setSaving(false);
    }
  };

  const deleteFile = async (file) => {
    if (!window.confirm(`Delete ${file.name}?`)) return;
    const fp = path ? `${path}/${file.name}` : file.name;
    try {
      await api.delete('/files/delete', { params: { path: fp } });
      toast.success('Deleted');
      loadFiles();
    } catch (err) {
      toast.error('Delete failed');
    }
  };

  const createFolder = async () => {
    if (!newFolderName.trim()) return;
    const fp = path ? `${path}/${newFolderName}` : newFolderName;
    try {
      await api.post('/files/mkdir', { path: fp });
      toast.success('Folder created');
      setNewFolderName('');
      setShowNewFolder(false);
      loadFiles();
    } catch (err) {
      toast.error('Failed to create folder');
    }
  };

  const onDrop = useCallback(async (acceptedFiles) => {
    const formData = new FormData();
    acceptedFiles.forEach(f => formData.append('files', f));
    try {
      await api.post(`/files/upload?path=${encodeURIComponent(path)}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success(`${acceptedFiles.length} file(s) uploaded`);
      loadFiles();
    } catch (err) {
      toast.error('Upload failed');
    }
  }, [path, loadFiles]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, noClick: true });

  const sortedFiles = [...files].sort((a, b) => {
    if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  return (
    <div style={{ display: 'flex', gap: 16, height: '100%', animation: 'slideIn 0.2s ease' }}>
      {/* File browser */}
      <div style={{ flex: editFile ? '0 0 360px' : 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* Toolbar */}
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Btn size="sm" icon="arrow-left" variant="ghost" onClick={() => {
            const parts = path.split('/').filter(Boolean);
            setPath(parts.slice(0, -1).join('/'));
          }} disabled={!path}>back</Btn>
          <Btn size="sm" icon="refresh" variant="ghost" onClick={() => loadFiles()}>refresh</Btn>
          <Btn size="sm" icon="folder-plus" variant="ghost" onClick={() => setShowNewFolder(v => !v)}>new folder</Btn>
          <div style={{ flex: 1 }} />
          <label style={{
            cursor: 'pointer', background: 'var(--yellow-bg)', border: '1px solid var(--yellow-border)',
            borderRadius: 7, padding: '5px 10px', fontSize: 11, fontFamily: 'var(--font-mono)',
            color: 'var(--yellow)', display: 'flex', alignItems: 'center', gap: 6
          }}>
            <i className="ti ti-upload" aria-hidden /> upload
            <input type="file" multiple style={{ display: 'none' }} onChange={e => onDrop(Array.from(e.target.files))} />
          </label>
        </div>

        {/* Breadcrumb */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
          {breadcrumbs.map((b, i) => (
            <React.Fragment key={i}>
              {i > 0 && <span>/</span>}
              <button onClick={() => navigateTo(i)} style={{
                background: 'none', border: 'none', cursor: 'pointer',
                color: i === breadcrumbs.length - 1 ? 'var(--yellow)' : 'var(--text-secondary)',
                fontFamily: 'var(--font-mono)', fontSize: 12, padding: '0 2px'
              }}>{b}</button>
            </React.Fragment>
          ))}
        </div>

        {/* New folder input */}
        {showNewFolder && (
          <div style={{ display: 'flex', gap: 8 }}>
            <input value={newFolderName} onChange={e => setNewFolderName(e.target.value)}
              placeholder="folder name" onKeyDown={e => e.key === 'Enter' && createFolder()}
              style={{
                flex: 1, background: 'var(--bg-800)', border: '1px solid var(--yellow-border)',
                borderRadius: 7, padding: '7px 12px', color: 'var(--text-primary)',
                fontFamily: 'var(--font-mono)', fontSize: 12, outline: 'none'
              }} autoFocus />
            <Btn size="sm" variant="primary" onClick={createFolder}>create</Btn>
          </div>
        )}

        {/* File list with drop zone */}
        <Card style={{ flex: 1, position: 'relative' }} {...getRootProps()}>
          <input {...getInputProps()} />
          {isDragActive && (
            <div style={{
              position: 'absolute', inset: 0, background: 'rgba(245,197,24,0.08)',
              border: '2px dashed var(--yellow)', borderRadius: 10, zIndex: 10,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 14, fontFamily: 'var(--font-mono)', color: 'var(--yellow)'
            }}>
              Drop files here to upload
            </div>
          )}
          <CardHeader>
            <CardTitle icon="folder">{path || 'server root'}</CardTitle>
            <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
              {loading ? 'loading...' : `${files.length} items`}
            </span>
          </CardHeader>

          <div style={{ overflowY: 'auto', maxHeight: 'calc(100vh - 280px)' }}>
            {loading ? (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                Loading...
              </div>
            ) : sortedFiles.length === 0 ? (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                Empty directory
              </div>
            ) : sortedFiles.map(file => {
              const { icon, color } = getFileIcon(file.name, file.type);
              return (
                <div key={file.name} style={{
                  display: 'flex', alignItems: 'center', gap: 10, padding: '9px 16px',
                  borderBottom: '1px solid var(--border)', cursor: 'pointer',
                  transition: 'background 0.1s'
                }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-750)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  onClick={() => file.type === 'dir' ? navigate(file.name) : openFile(file)}
                >
                  <i className={`ti ti-${icon}`} style={{ fontSize: 16, color, flexShrink: 0 }} aria-hidden />
                  <span style={{ flex: 1, fontSize: 13, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {file.name}
                  </span>
                  <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', flexShrink: 0 }}>
                    {file.type === 'dir' ? '—' : formatBytes(file.size)}
                  </span>
                  {file.type !== 'dir' && (
                    <button onClick={e => { e.stopPropagation(); deleteFile(file); }}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '2px 4px', borderRadius: 4 }}
                      onMouseEnter={e => e.currentTarget.style.color = 'var(--red)'}
                      onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}>
                      <i className="ti ti-trash" style={{ fontSize: 14 }} aria-hidden />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Monaco Editor */}
      {editFile && (
        <Card style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <CardHeader>
            <CardTitle icon="file-code">{editFile.name}</CardTitle>
            <div style={{ display: 'flex', gap: 8 }}>
              <Btn size="sm" icon="x" variant="ghost" onClick={() => setEditFile(null)}>close</Btn>
              <Btn size="sm" icon="device-floppy" variant="primary" onClick={saveFile} disabled={saving}>
                {saving ? 'saving...' : 'save'}
              </Btn>
            </div>
          </CardHeader>
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <Editor
              height="calc(100vh - 220px)"
              language={getMonacoLang(editFile.name)}
              value={editContent}
              onChange={v => setEditContent(v || '')}
              theme="vs-dark"
              options={{
                fontSize: 13,
                fontFamily: 'JetBrains Mono, monospace',
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                lineNumbers: 'on',
                wordWrap: 'on',
                tabSize: 2,
                padding: { top: 12 }
              }}
            />
          </div>
        </Card>
      )}
    </div>
  );
}
