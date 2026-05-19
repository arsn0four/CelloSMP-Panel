import React, { useEffect, useState } from 'react';
import api from '../utils/api';
import { Card, CardHeader, CardTitle, Badge, Btn } from '../components/UI';
import toast from 'react-hot-toast';

const STATUS_COLOR = { running: 'green', idle: 'gray', crashed: 'red', starting: 'yellow' };
const STATUS_ICON  = { running: 'player-play', idle: 'player-pause', crashed: 'alert-triangle', starting: 'loader' };

export default function Bots() {
  const [bots, setBots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBot, setSelectedBot] = useState(null);
  const [botLogs, setBotLogs] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: '', script: '', description: '', autoReconnect: false });
  const [chatMsg, setChatMsg] = useState('');

  const load = async () => {
    setLoading(true);
    try { const res = await api.get('/bots'); setBots(res.data); }
    catch { toast.error('Failed to load bots'); }
    finally { setLoading(false); }
  };

  const loadLogs = async (id) => {
    try { const res = await api.get(`/bots/${id}/logs`); setBotLogs(res.data); }
    catch { setBotLogs([]); }
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (selectedBot) loadLogs(selectedBot.id);
  }, [selectedBot]);

  const botAction = async (id, action) => {
    try {
      await api.post(`/bots/${id}/${action}`);
      toast.success(`Bot ${action}ed`);
      await load();
      if (selectedBot?.id === id) {
        const updated = bots.find(b => b.id === id);
        if (updated) setSelectedBot(updated);
      }
    } catch (err) { toast.error(err.response?.data?.error || 'Action failed'); }
  };

  const deleteBot = async (id) => {
    if (!window.confirm('Delete this bot?')) return;
    try {
      await api.delete(`/bots/${id}`);
      toast.success('Bot deleted');
      if (selectedBot?.id === id) setSelectedBot(null);
      load();
    } catch { toast.error('Delete failed'); }
  };

  const createBot = async () => {
    if (!form.name || !form.script) return toast.error('Name and script required');
    try {
      await api.post('/bots', form);
      toast.success('Bot created!');
      setShowCreate(false);
      setForm({ name: '', script: '', description: '', autoReconnect: false });
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Create failed'); }
  };

  const sendBotChat = () => {
    if (!chatMsg.trim() || !selectedBot) return;
    api.post('/server/command', { command: `say [${selectedBot.name}] ${chatMsg}` });
    toast.success('Message sent');
    setChatMsg('');
  };

  return (
    <div style={{ display: 'flex', gap: 16, height: '100%', animation: 'slideIn 0.2s ease' }}>
      {/* Bot list */}
      <div style={{ flex: '0 0 340px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <Btn icon="refresh" variant="ghost" size="sm" onClick={load}>refresh</Btn>
          <Btn icon="plus" variant="primary" size="sm" onClick={() => setShowCreate(v => !v)}>new bot</Btn>
        </div>

        {/* Create form */}
        {showCreate && (
          <Card>
            <CardHeader><CardTitle icon="robot">new bot</CardTitle></CardHeader>
            <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                { key: 'name', label: 'BOT NAME', placeholder: 'CelloBot_Farmer' },
                { key: 'script', label: 'SCRIPT FILE', placeholder: 'farmer.js' },
                { key: 'description', label: 'DESCRIPTION', placeholder: 'What does this bot do?' },
              ].map(({ key, label, placeholder }) => (
                <div key={key}>
                  <label style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', letterSpacing: '0.08em', display: 'block', marginBottom: 4 }}>{label}</label>
                  <input value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                    placeholder={placeholder}
                    style={{
                      width: '100%', background: 'var(--bg-700)', border: '1px solid var(--border-em)',
                      borderRadius: 6, padding: '7px 10px', color: 'var(--text-primary)',
                      fontFamily: 'var(--font-mono)', fontSize: 12, outline: 'none'
                    }} />
                </div>
              ))}
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                <input type="checkbox" checked={form.autoReconnect} onChange={e => setForm(f => ({ ...f, autoReconnect: e.target.checked }))} />
                auto-reconnect on crash
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                <Btn variant="ghost" size="sm" onClick={() => setShowCreate(false)} style={{ flex: 1, justifyContent: 'center' }}>cancel</Btn>
                <Btn variant="primary" size="sm" icon="plus" onClick={createBot} style={{ flex: 1, justifyContent: 'center' }}>create</Btn>
              </div>
            </div>
          </Card>
        )}

        <Card style={{ flex: 1 }}>
          <CardHeader>
            <CardTitle icon="robot">bots</CardTitle>
            <Badge color="gray">{bots.length}</Badge>
          </CardHeader>
          {loading ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 12 }}>Loading...</div>
          ) : bots.map(bot => (
            <div key={bot.id}
              onClick={() => setSelectedBot(bot)}
              style={{
                padding: '12px 16px', borderBottom: '1px solid var(--border)', cursor: 'pointer',
                background: selectedBot?.id === bot.id ? 'var(--yellow-bg)' : 'transparent',
                borderLeft: selectedBot?.id === bot.id ? '2px solid var(--yellow)' : '2px solid transparent',
                transition: 'all 0.1s'
              }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <div style={{ fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <i className={`ti ti-${STATUS_ICON[bot.status] || 'robot'}`}
                    style={{ fontSize: 14, color: `var(--${STATUS_COLOR[bot.status] || 'gray-400'})`,
                      animation: bot.status === 'starting' ? 'spin 1s linear infinite' : 'none' }} aria-hidden />
                  {bot.name}
                </div>
                <Badge color={STATUS_COLOR[bot.status] || 'gray'}>{bot.status}</Badge>
              </div>
              {bot.description && (
                <div style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: 8 }}>{bot.description}</div>
              )}
              <div style={{ display: 'flex', gap: 6 }}>
                {bot.status !== 'running' ? (
                  <Btn size="sm" icon="player-play" variant="primary" onClick={e => { e.stopPropagation(); botAction(bot.id, 'start'); }}>start</Btn>
                ) : (
                  <Btn size="sm" icon="player-stop" variant="ghost" onClick={e => { e.stopPropagation(); botAction(bot.id, 'stop'); }}>stop</Btn>
                )}
                <Btn size="sm" icon="refresh" variant="ghost" onClick={e => { e.stopPropagation(); botAction(bot.id, 'restart'); }}>restart</Btn>
                <Btn size="sm" icon="trash" variant="danger" onClick={e => { e.stopPropagation(); deleteBot(bot.id); }}>del</Btn>
              </div>
            </div>
          ))}
        </Card>
      </div>

      {/* Bot detail / logs */}
      {selectedBot ? (
        <Card style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <CardHeader>
            <CardTitle icon="terminal-2">{selectedBot.name} — logs</CardTitle>
            <div style={{ display: 'flex', gap: 8 }}>
              <Btn size="sm" icon="refresh" variant="ghost" onClick={() => loadLogs(selectedBot.id)}>refresh</Btn>
              <Badge color={STATUS_COLOR[selectedBot.status] || 'gray'}>{selectedBot.status}</Badge>
            </div>
          </CardHeader>

          <div style={{
            flex: 1, overflowY: 'auto', background: '#0A0A0A', padding: '12px 14px',
            fontFamily: 'var(--font-mono)', fontSize: 12, lineHeight: 1.8, minHeight: 300
          }}>
            {botLogs.length === 0 ? (
              <span style={{ color: 'var(--text-muted)' }}>No logs yet.</span>
            ) : botLogs.map((log, i) => (
              <div key={i} style={{ color: log.startsWith('[ERROR]') ? 'var(--red)' : 'var(--gray-200)', marginBottom: 1 }}>{log}</div>
            ))}
          </div>

          {/* Bot chat */}
          <div style={{ padding: 14, borderTop: '1px solid var(--border)', display: 'flex', gap: 10 }}>
            <input value={chatMsg} onChange={e => setChatMsg(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendBotChat()}
              placeholder="Send chat message as bot..."
              style={{
                flex: 1, background: 'var(--bg-700)', border: '1px solid var(--border-em)',
                borderRadius: 7, padding: '8px 12px', color: 'var(--text-primary)',
                fontFamily: 'var(--font-mono)', fontSize: 12, outline: 'none'
              }} />
            <Btn size="sm" icon="send" variant="primary" onClick={sendBotChat}>send</Btn>
          </div>
        </Card>
      ) : (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 13 }}>
          Select a bot to view logs
        </div>
      )}
    </div>
  );
}
