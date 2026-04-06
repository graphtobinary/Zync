import { NativeModules } from 'react-native';
import SSHClient from '@speedshield/react-native-ssh-sftp';

/**
 * Each `execute()` opens a one-off SSH exec channel — not an interactive login shell.
 * Plain `history` is a shell builtin (often missing in `/bin/sh`) and has no session list here.
 * Prefer reading persisted files (same lines you see on a normal SSH login after HISTFILE loads),
 * then non-interactive bash — avoid `bash -ic` (needs a TTY; can stall or confuse NMSSH on iOS).
 */
/**
 * Rewrite bare `history` for non-interactive exec (must run on the user-typed command
 * before any `cd … &&` prefix, or the pattern no longer matches).
 */
export function adaptExecCommandForRemoteShell(command: string): string {
  const trimmed = command.trim();
  const m = trimmed.match(/^history(?:\s+(\d+))?\s*$/i);
  if (!m) {
    return command;
  }
  const lastN = m[1] ?? '500';
  const histArg = m[1] ? ` ${m[1]}` : '';
  const bashHistory = JSON.stringify(`history${histArg}`);
  return (
    `tail -n ${lastN} ~/.bash_history 2>/dev/null || ` +
    `(test -r ~/.zsh_history && tail -n ${lastN} ~/.zsh_history | sed 's/^:[^;]*;//') || ` +
    `bash -lc ${bashHistory} 2>/dev/null || true`
  );
}

class SSHService {
  private client: any | null = null;
  private isConnected: boolean = false;
  private onDataCallback: ((data: string) => void) | null = null;

  async connect(host: string, port: number, username: string, password?: string, privateKey?: string): Promise<boolean> {
    const { RNSSHClient } = NativeModules;
    if (!RNSSHClient) {
      console.error('SSH Native Module not found in bridge.');
      throw new Error(
        'SSH Connections are not supported on Apple Silicon Simulators with this library. ' +
        'Please use a Physical Device for testing SSH functionality.'
      );
    }
    try {
      if (password) {
        this.client = await SSHClient.connectWithPassword(host, port, username, password);
      } else if (privateKey) {
        this.client = await SSHClient.connectWithKey(host, port, username, privateKey);
      } else {
        throw new Error('Either password or private key must be provided');
      }

      this.isConnected = true;
      return true;
    } catch (error) {
      console.error('SSH Connection Failed:', error);
      throw error;
    }
  }

  async startShell(onData: (data: string) => void) {
    if (!this.isConnected || !this.client) {
      throw new Error('Not connected to SSH server');
    }

    this.onDataCallback = onData;

    this.client.on('Shell', (event: string) => {
      if (event && this.onDataCallback) {
         console.log('SSH Output Received:', event.length, 'bytes');
         this.onDataCallback(event);
      }
    });

    await this.client.startShell('xterm');
  }

  async execute(command: string): Promise<string> {
    if (!this.isConnected || !this.client) {
      throw new Error('Not connected to SSH server');
    }
    const adapted = adaptExecCommandForRemoteShell(command);
    const raw = await this.client.execute(adapted);
    if (raw == null) {
      return '';
    }
    return typeof raw === 'string' ? raw : String(raw);
  }

  async writeCommand(command: string) {
    if (!this.isConnected || !this.client) {
      throw new Error('Not connected to SSH server');
    }

    try {
      console.log('SSH Input Sending:', JSON.stringify(command));
      await this.client.writeToShell(command);
    } catch (error) {
      console.error('Error writing to shell:', error);
    }
  }

  disconnect() {
    if (this.client) {
      try {
        this.client.closeShell();
        this.client.disconnect();
      } catch (e) {
        console.error('Error disconnecting:', e);
      } finally {
        this.isConnected = false;
        this.client = null;
        this.onDataCallback = null;
      }
    }
  }
}

export const sshService = new SSHService();
