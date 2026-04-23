import { NativeModules } from 'react-native';
import SSHClient, { PtyType } from '@speedshield/react-native-ssh-sftp';

/** Binary-safe write: NMSSH channel expects a string of byte values 0–255. */
export function uint8ArrayToByteString(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i++) {
    s += String.fromCharCode(bytes[i]!);
  }
  return s;
}

/**
 * One SSH connection with a single interactive PTY shell (xterm).
 * Create a new instance per concurrent shell session.
 */
export class SSHSession {
  private client: InstanceType<typeof SSHClient> | null = null;
  private shellListener: ((data: string) => void) | null = null;

  get connected(): boolean {
    return this.client != null;
  }

  async connect(
    host: string,
    port: number,
    username: string,
    password?: string,
    privateKey?: string,
  ): Promise<void> {
    const { RNSSHClient } = NativeModules;
    if (!RNSSHClient) {
      throw new Error(
        'SSH Connections are not supported on Apple Silicon Simulators with this library. ' +
          'Please use a physical device for SSH.',
      );
    }
    if (password) {
      this.client = await SSHClient.connectWithPassword(host, port, username, password);
    } else if (privateKey) {
      this.client = await SSHClient.connectWithKey(host, port, username, privateKey);
    } else {
      throw new Error('Either password or private key must be provided');
    }
  }

  /**
   * Opens an xterm PTY and streams output to `onData`.
   * Call once per session before `sendBytes`.
   */
  async startInteractiveShell(onData: (chunk: string) => void): Promise<void> {
    if (!this.client) {
      throw new Error('Not connected');
    }
    this.shellListener = onData;
    this.client.on('Shell', (event: string) => {
      if (event != null && this.shellListener) {
        this.shellListener(event);
      }
    });
    await this.client.startShell(PtyType.XTERM);
  }

  async sendBytes(bytes: Uint8Array): Promise<void> {
    if (!this.client) {
      return;
    }
    const payload = uint8ArrayToByteString(bytes);
    await this.client.writeToShell(payload);
  }

  disconnect(): void {
    this.shellListener = null;
    if (this.client) {
      try {
        this.client.closeShell();
        this.client.disconnect();
      } catch {
        /* ignore */
      } finally {
        this.client = null;
      }
    }
  }
}
