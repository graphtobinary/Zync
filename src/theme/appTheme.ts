import type { ThemeMode } from '../store/useZyncStore';

/** Minimal xterm.js theme shape (see @xterm/xterm ITheme). */
export type XtermThemeColors = Record<string, string | number | undefined>;

export type AppChromeColors = {
  background: string;
  surface: string;
  text: string;
  textMuted: string;
  border: string;
  tabBar: string;
  accent: string;
  danger: string;
};

export const chromeDark: AppChromeColors = {
  background: '#121212',
  surface: '#1e1e1e',
  text: '#ffffff',
  textMuted: '#888888',
  border: '#333333',
  tabBar: '#1e1e1e',
  accent: '#007AFF',
  danger: '#ff5555',
};

export const chromeLight: AppChromeColors = {
  background: '#f2f2f7',
  surface: '#ffffff',
  text: '#000000',
  textMuted: '#666666',
  border: '#c6c6c8',
  tabBar: '#ffffff',
  accent: '#007AFF',
  danger: '#ff3b30',
};

export function getChromeColors(theme: ThemeMode): AppChromeColors {
  return theme === 'light' ? chromeLight : chromeDark;
}

export function getXtermTheme(theme: ThemeMode): XtermThemeColors {
  if (theme === 'light') {
    return {
      background: '#ffffff',
      foreground: '#1a1a1a',
      cursor: '#007AFF',
      cursorAccent: '#ffffff',
      selectionBackground: '#007AFF44',
      black: '#000000',
      red: '#c62828',
      green: '#2e7d32',
      yellow: '#f9a825',
      blue: '#1565c0',
      magenta: '#6a1b9a',
      cyan: '#00838f',
      white: '#ffffff',
      brightBlack: '#616161',
      brightRed: '#e53935',
      brightGreen: '#43a047',
      brightYellow: '#fdd835',
      brightBlue: '#1e88e5',
      brightMagenta: '#8e24aa',
      brightCyan: '#00acc1',
      brightWhite: '#fafafa',
    };
  }
  return {
    background: '#0c0c0c',
    foreground: '#f8f8f2',
    cursor: '#50fa7b',
    cursorAccent: '#0c0c0c',
    selectionBackground: '#44475a',
    black: '#21222c',
    red: '#ff5555',
    green: '#50fa7b',
    yellow: '#f1fa8c',
    blue: '#bd93f9',
    magenta: '#ff79c6',
    cyan: '#8be9fd',
    white: '#f8f8f2',
    brightBlack: '#6272a4',
    brightRed: '#ff6e6e',
    brightGreen: '#69ff94',
    brightYellow: '#ffffa5',
    brightBlue: '#d6acff',
    brightMagenta: '#ff92df',
    brightCyan: '#a4ffff',
    brightWhite: '#ffffff',
  };
}
