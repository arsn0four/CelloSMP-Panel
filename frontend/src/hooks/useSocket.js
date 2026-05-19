import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { useStore } from '../store';
import api from '../utils/api';

let socketInstance = null;

export function useSocket() {
  const token = useStore(s => s.token);
  const user = useStore(s => s.user);
  const setUser = useStore(s => s.setUser);
  const setServerStatus = useStore(s => s.setServerStatus);
  const setServerStats = useStore(s => s.setServerStats);
  const setServerInfo = useStore(s => s.setServerInfo);
  const setPlayers = useStore(s => s.setPlayers);
  const addConsoleLog = useStore(s => s.addConsoleLog);
  const setConsoleLogs = useStore(s => s.setConsoleLogs);
  const socketRef = useRef(null);

  // Load user profile if we have a token but no user yet (e.g. page refresh)
  useEffect(() => {
    if (token && !user) {
      api.get('/auth/me').then(res => setUser(res.data)).catch(() => {});
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;

    const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || (
      process.env.NODE_ENV === 'production'
        ? window.location.origin
        : 'http://localhost:3001'
    );

    if (!socketInstance || !socketInstance.connected) {
      socketInstance = io(SOCKET_URL, {
        auth: { token },
        reconnection: true,
        reconnectionDelay: 2000,
        reconnectionAttempts: 10,
      });
    }

    socketRef.current = socketInstance;
    const socket = socketInstance;

    socket.on('connect', () => {
      console.log('[Socket] Connected');
      setServerStatus(prev => prev === 'unknown' ? 'connecting' : prev);
    });

    socket.on('disconnect', () => {
      console.log('[Socket] Disconnected');
    });

    socket.on('server:state', (state) => {
      setServerStatus(state.status);
      setServerStats({
        cpu: state.cpu,
        ram: state.ram,
        tps: state.tps,
        mspt: state.mspt,
        players: state.players?.length || 0,
        uptime: state.uptime
      });
      setServerInfo({
        version: state.version,
        java: state.java,
        port: state.port,
        status: state.status
      });
      setPlayers(state.players || []);
      if (state.logs) setConsoleLogs(state.logs);
    });

    socket.on('server:stats', (stats) => {
      setServerStats(stats);
    });

    socket.on('server:status', (status) => {
      setServerStatus(status);
    });

    socket.on('server:players', (players) => {
      setPlayers(players);
    });

    socket.on('console:line', (line) => {
      addConsoleLog(line);
    });

    return () => {
      socket.off('server:state');
      socket.off('server:stats');
      socket.off('server:status');
      socket.off('server:players');
      socket.off('console:line');
    };
  }, [token]);

  const sendCommand = (cmd) => {
    socketRef.current?.emit('console:command', cmd);
  };

  const serverAction = (action) => {
    socketRef.current?.emit(`server:${action}`);
  };

  return { socket: socketRef.current, sendCommand, serverAction };
}
