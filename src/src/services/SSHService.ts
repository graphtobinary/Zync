import { NativeModules } from 'react-native';
import SSHClient from '@speedshield/react-native-ssh-sftp';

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
    return await this.client.execute(command);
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
