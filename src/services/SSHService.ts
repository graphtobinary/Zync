/**
 * Helpers for optional one-off `execute()` usage (non-interactive).
 * Interactive terminals use [SSHSession] with a real PTY instead.
 */
export { SSHSession, uint8ArrayToByteString } from './SSHSession';

/**
 * Each `execute()` opens a one-off SSH exec channel — not an interactive login shell.
 * Use only for ad-hoc remote commands, not the full-screen terminal.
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
