import { create } from 'zustand';

export const useStore = create((set, get) => ({
  // Auth
  token: localStorage.getItem('cello_token'),
  user: null,
  setToken: (token) => {
    localStorage.setItem('cello_token', token);
    set({ token });
  },
  setUser: (user) => set({ user }),
  logout: () => {
    localStorage.removeItem('cello_token');
    set({ token: null, user: null, activeTab: 'dashboard' });
  },

  // Server State
  serverStatus: 'unknown',
  serverStats: {
    cpu: 0, ram: { used: 0, max: 8, pct: 0 },
    tps: 20, mspt: 0, players: 0, uptime: 0
  },
  serverInfo: {
    version: 'Loading...', java: '', port: 25565, status: 'unknown'
  },
  players: [],
  consoleLogs: [],

  setServerStatus: (status) => set({ serverStatus: status }),
  setServerStats: (stats) => set({ serverStats: stats }),
  setServerInfo: (info) => set({ serverInfo: info }),
  setPlayers: (players) => set({ players }),
  addConsoleLog: (log) => set(state => ({
    consoleLogs: [...state.consoleLogs.slice(-499), log]
  })),
  setConsoleLogs: (logs) => set({ consoleLogs: logs }),

  // UI
  activeTab: 'dashboard',
  setActiveTab: (tab) => set({ activeTab: tab }),
  sidebarCollapsed: false,
  toggleSidebar: () => set(state => ({ sidebarCollapsed: !state.sidebarCollapsed })),
}));
