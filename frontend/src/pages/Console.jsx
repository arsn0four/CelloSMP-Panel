import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useStore } from '../store';
import { useSocket } from '../hooks/useSocket';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { Card, CardHeader, CardTitle, Btn } from '../components/UI';

const LOG_COLORS = {
  info: 'var(--blue)', warn: 'var(--yellow)', error: 'var(--red)',
  join: 'var(--green)', leave: 'var(--gray-300)', cmd: 'var(--yellow)', default: 'var(--gray-300)',
};
const LOG_TAGS = {
  info: '[INFO]', warn: '[WARN]', error: '[ERR]',
  join: '[JOIN]', leave: '[QUIT]', cmd: '[CMD]', default: '[LOG]',
};

export default function Console() {
  const logs = useStore(s => s.consoleLogs);
  const user = useStore(s => s.user);
  const { sendCommand } = useSocket();
  const { isMobile } = useBreakpoint();
  const canSend = ['owner', 'admin'].includes(user?.role);
  const [cmd, setCmd] = useState('');
  const [filter, setFilter] = useState('');
  const [autoScroll, setAutoScroll] = useState(true);
  const [filterType, setFilterType] = useState('all');
  const [cmdHistory, setCmdHistory] = useState([]);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [showFilters, setShowFilters] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    if (autoScroll && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, autoScroll]);

  const handleScroll = useCallback((e) => {
    const el = e.target;
    setAutoScroll(el.scrollHeight - el.scrollTop - el.clientHeight < 60);
  }, []);

  const handleSubmit = () => {
    const trimmed = cmd.trim();
    if (!trimmed) return;
    sendCommand(trimmed);
    setCmdHistory(h => [trimmed, ...h.slice(0, 49)]);
    setHistoryIdx(-1);
    setCmd('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      const next = Math.min(historyIdx + 1, cmdHistory.length - 1);
      setHistoryIdx(next); setCmd(cmdHistory[next] || '');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = Math.max(historyIdx - 1, -1);
      setHistoryIdx(next); setCmd(next === -1 ? '' : cmdHistory[next] || '');
    }
  };

  const filteredLogs = logs.filter(log => {
    if (filterType !== 'all' && log.type !== filterType) return false;
    if (filter && !log.text?.toLowerCase().includes(filter.toLowerCase())) return false;
    return true;
  });

  const formatTs = (iso) => {
    try { return new Date(iso).toLocaleTimeString('en', { hour12: false }); }
    catch { return ''; }
  };

  const logH = isMobile ? 'calc(100dvh - 260px)' : 'calc(100dvh - 300px)';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? 10 : 14, height: '100%', animation: 'slideIn 0.2s ease' }}>

      {/* Toolbar — adapts to screen */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        {/* Search */}
        <div style={{ position: 'relative', flex: 1, minWidth: 120 }}>
          <i className="ti ti-search" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 13, color: 'var(--text-muted)' }} aria-hidden/>
          <input value={filter} onChange={e => setFilter(e.target.value)} placeholder="Search logs…"
            style={{ width: '100%', boxSizing: 'border-box', background: 'var(--bg-800)', border: '1px solid var(--border-em)', borderRadius: 8, padding: '8px 10px 8px 32px', color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', fontSize: 12, outline: 'none' }}/>
        </div>

        {/* On mobile: toggle filter drawer; on desktop: show all inline */}
        {isMobile ? (
          <>
            <Btn size="sm" icon="filter" variant={showFilters ? 'primary' : 'ghost'} onClick={() => setShowFilters(v => !v)}>filter</Btn>
            <Btn size="sm" icon="trash" variant="ghost" onClick={() => useStore.getState().setConsoleLogs([])}>clear</Btn>
            <Btn size="sm" variant={autoScroll ? 'primary' : 'ghost'} onClick={() => setAutoScroll(v => !v)}>
              {autoScroll ? '▼ live' : '⏸ pause'}
            </Btn>
          </>
        ) : (
          <>
            {['all','info','warn','error','join','cmd'].map(t => (
              <Btn key={t} size="sm" variant={filterType === t ? 'primary' : 'ghost'} onClick={() => setFilterType(t)}>{t}</Btn>
            ))}
            <Btn size="sm" icon="trash" variant="ghost" onClick={() => useStore.getState().setConsoleLogs([])}>clear</Btn>
            <Btn size="sm" icon={autoScroll ? 'arrows-down' : 'player-pause'} variant={autoScroll ? 'primary' : 'ghost'} onClick={() => setAutoScroll(v => !v)}>
              {autoScroll ? 'live' : 'paused'}
            </Btn>
          </>
        )}
      </div>

      {/* Mobile filter chips row */}
      {isMobile && showFilters && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {['all','info','warn','error','join','cmd'].map(t => (
            <Btn key={t} size="sm" variant={filterType === t ? 'primary' : 'ghost'} onClick={() => { setFilterType(t); setShowFilters(false); }}>{t}</Btn>
          ))}
        </div>
      )}

      {/* Console output */}
      <Card style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <CardHeader>
          <CardTitle icon="terminal-2">console output</CardTitle>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>{filteredLogs.length} lines</span>
            {filterType !== 'all' && (
              <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--yellow)', cursor: 'pointer' }} onClick={() => setFilterType('all')}>✕ {filterType}</span>
            )}
          </div>
        </CardHeader>

        <div ref={containerRef} onScroll={handleScroll}
          style={{ flex: 1, overflowY: 'auto', background: '#090909', padding: '10px 12px', fontFamily: 'var(--font-mono)', fontSize: isMobile ? 11 : 12, lineHeight: 1.8, minHeight: 200, maxHeight: logH, WebkitOverflowScrolling: 'touch' }}>
          {filteredLogs.length === 0 && (
            <div style={{ color: 'var(--text-muted)', padding: '20px 0', textAlign: 'center' }}>
              {filter ? 'No matching entries' : 'No logs yet — start the server!'}
            </div>
          )}
          {filteredLogs.map((log, i) => (
            <div key={i} style={{ display: 'flex', gap: isMobile ? 6 : 10, alignItems: 'flex-start', marginBottom: 1 }}>
              {!isMobile && (
                <span style={{ color: 'var(--text-muted)', flexShrink: 0, userSelect: 'none', fontSize: 10 }}>{formatTs(log.ts)}</span>
              )}
              <span style={{ color: LOG_COLORS[log.type] || LOG_COLORS.default, flexShrink: 0, userSelect: 'none', fontSize: 10 }}>
                {LOG_TAGS[log.type] || LOG_TAGS.default}
              </span>
              <span style={{ color: 'var(--gray-200)', wordBreak: 'break-all', flex: 1 }}>{log.text}</span>
            </div>
          ))}
          <div ref={bottomRef}/>
        </div>

        {/* Command input */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', borderTop: '1px solid var(--border-em)', background: '#060606' }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, color: canSend ? 'var(--yellow)' : 'var(--text-muted)', flexShrink: 0 }}>$</span>
          <input
            ref={inputRef} value={cmd}
            onChange={e => canSend && setCmd(e.target.value)}
            onKeyDown={e => { if (!canSend) return; if (e.key === 'Enter') handleSubmit(); else handleKeyDown(e); }}
            placeholder={canSend ? (isMobile ? 'Enter command…' : 'Enter command… (↑↓ history)') : 'Read-only view'}
            disabled={!canSend}
            style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', fontFamily: 'var(--font-mono)', fontSize: isMobile ? 13 : 13, color: canSend ? 'var(--text-primary)' : 'var(--text-muted)', caretColor: 'var(--yellow)', cursor: canSend ? 'text' : 'not-allowed' }}
          />
          {canSend && (
            <button onClick={handleSubmit} style={{ background: 'var(--yellow-bg)', border: '1px solid var(--yellow-border)', borderRadius: 6, padding: '6px 12px', color: 'var(--yellow)', fontFamily: 'var(--font-mono)', fontSize: 12, cursor: 'pointer', flexShrink: 0 }}>
              <i className="ti ti-send" style={{ fontSize: 14 }}/>
            </button>
          )}
        </div>
      </Card>

      {/* Command history (desktop only) */}
      {!isMobile && cmdHistory.length > 0 && (
        <Card>
          <CardHeader><CardTitle icon="history">history</CardTitle></CardHeader>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, padding: 12 }}>
            {cmdHistory.slice(0, 10).map((h, i) => (
              <button key={i} onClick={() => { setCmd(h); inputRef.current?.focus(); }}
                style={{ background: 'var(--bg-700)', border: '1px solid var(--border)', borderRadius: 5, padding: '4px 10px', fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                {h}
              </button>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
