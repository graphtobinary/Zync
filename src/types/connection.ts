export type AuthType = 'password' | 'key';

export type SavedConnection = {
  id: string;
  name?: string;
  host: string;
  port: number;
  username: string;
  authType: AuthType;
};

export type ShellSessionInfo = {
  id: string;
  host: string;
  port: number;
  username: string;
  status: 'connecting' | 'connected' | 'disconnected' | 'error';
  error?: string;
};
