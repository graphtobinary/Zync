import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import EncryptedStorage from 'react-native-encrypted-storage';
import type { SavedConnection, ShellSessionInfo } from '../types/connection';

/** In-memory only — credentials for an active / pending shell session (not persisted). */
export type SessionLaunch = {
  host: string;
  port: number;
  username: string;
  password?: string;
  privateKey?: string;
  connectionId?: string;
};

const encryptedStorage = {
  setItem: async (name: string, value: string) => {
    await EncryptedStorage.setItem(name, value);
  },
  getItem: async (name: string): Promise<string | null> => {
    return EncryptedStorage.getItem(name);
  },
  removeItem: async (name: string) => {
    await EncryptedStorage.removeItem(name);
  },
};

export type ThemeMode = 'dark' | 'light';

type ZyncState = {
  theme: ThemeMode;
  terminalFontSize: number;
  savedConnections: SavedConnection[];
  shellSessions: ShellSessionInfo[];
  /** Volatile map for ShellDetail + Shells tab (cleared on disconnect). */
  sessionLaunchById: Record<string, SessionLaunch>;

  setTheme: (theme: ThemeMode) => void;
  setTerminalFontSize: (n: number) => void;
  setSavedConnections: (list: SavedConnection[]) => void;
  addSavedConnection: (c: SavedConnection) => void;
  removeSavedConnection: (id: string) => void;

  registerSessionLaunch: (sessionId: string, launch: SessionLaunch) => void;
  unregisterSessionLaunch: (sessionId: string) => void;

  upsertShellSession: (s: ShellSessionInfo) => void;
  removeShellSession: (id: string) => void;
};

export const useZyncStore = create<ZyncState>()(
  persist(
    set => ({
      theme: 'dark',
      terminalFontSize: 12,
      savedConnections: [],
      shellSessions: [],
      sessionLaunchById: {},

      setTheme: theme => set({ theme }),
      setTerminalFontSize: terminalFontSize => set({ terminalFontSize }),
      setSavedConnections: savedConnections => set({ savedConnections }),

      addSavedConnection: c =>
        set(state => ({
          savedConnections: [...state.savedConnections.filter(x => x.id !== c.id), c],
        })),

      removeSavedConnection: id =>
        set(state => ({
          savedConnections: state.savedConnections.filter(x => x.id !== id),
        })),

      registerSessionLaunch: (sessionId, launch) =>
        set(state => ({
          sessionLaunchById: { ...state.sessionLaunchById, [sessionId]: launch },
        })),

      unregisterSessionLaunch: sessionId =>
        set(state => {
          const next = { ...state.sessionLaunchById };
          delete next[sessionId];
          return { sessionLaunchById: next };
        }),

      upsertShellSession: s =>
        set(state => {
          const rest = state.shellSessions.filter(x => x.id !== s.id);
          return { shellSessions: [...rest, s] };
        }),

      removeShellSession: id =>
        set(state => ({
          shellSessions: state.shellSessions.filter(x => x.id !== id),
        })),
    }),
    {
      name: 'zync-store',
      storage: createJSONStorage(() => encryptedStorage),
      partialize: state => ({
        theme: state.theme,
        terminalFontSize: state.terminalFontSize,
        savedConnections: state.savedConnections,
      }),
    },
  ),
);
