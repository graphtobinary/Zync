import * as Keychain from 'react-native-keychain';

function pwdService(connectionId: string): string {
  return `zync.pwd.${connectionId}`;
}

function keyService(connectionId: string): string {
  return `zync.key.${connectionId}`;
}

export async function savePassword(connectionId: string, password: string): Promise<void> {
  await Keychain.setGenericPassword('zync', password, { service: pwdService(connectionId) });
}

export async function savePrivateKey(connectionId: string, privateKey: string): Promise<void> {
  await Keychain.setGenericPassword('zync', privateKey, { service: keyService(connectionId) });
}

export async function loadPassword(connectionId: string): Promise<string | null> {
  const c = await Keychain.getGenericPassword({ service: pwdService(connectionId) });
  return c ? c.password : null;
}

export async function loadPrivateKey(connectionId: string): Promise<string | null> {
  const c = await Keychain.getGenericPassword({ service: keyService(connectionId) });
  return c ? c.password : null;
}

export async function deleteConnectionSecrets(connectionId: string): Promise<void> {
  await Keychain.resetGenericPassword({ service: pwdService(connectionId) });
  await Keychain.resetGenericPassword({ service: keyService(connectionId) });
}
