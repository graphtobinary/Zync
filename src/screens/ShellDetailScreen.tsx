import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import { XtermJsWebView, type XtermWebViewHandle } from '@fressh/react-native-xtermjs-webview';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SSHSession } from '../services/SSHSession';
import { applyShellModifiers, type ShellModifier } from '../lib/sshModifiers';
import { TerminalKeyboardToolbar } from '../components/TerminalKeyboardToolbar';
import { useZyncStore } from '../store/useZyncStore';
import { getChromeColors, getXtermTheme } from '../theme/appTheme';
import type { RootStackParamList } from '../../App';
import * as ConnectionSecrets from '../storage/connectionSecrets';

type Nav = NativeStackNavigationProp<RootStackParamList, 'ShellDetail'>;
type R = RouteProp<RootStackParamList, 'ShellDetail'>;

type Props = { navigation: Nav; route: R };

const encoder = new TextEncoder();

function stringToUtf8Bytes(s: string): Uint8Array {
  return encoder.encode(s);
}

function nativeStringToBytes(s: string): Uint8Array {
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) {
    // eslint-disable-next-line no-bitwise -- byte from NSString
    out[i] = s.charCodeAt(i) & 0xff;
  }
  return out;
}

const ShellDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { sessionId } = route.params;

  const launch = useZyncStore(s => s.sessionLaunchById[sessionId]);
  const unregisterSessionLaunch = useZyncStore(s => s.unregisterSessionLaunch);

  const theme = useZyncStore(s => s.theme);
  const terminalFontSize = useZyncStore(s => s.terminalFontSize);
  const upsertShellSession = useZyncStore(s => s.upsertShellSession);
  const removeShellSession = useZyncStore(s => s.removeShellSession);

  const chrome = getChromeColors(theme);
  const xtermTheme = getXtermTheme(theme);

  const xtermRef = useRef<XtermWebViewHandle | null>(null);
  const sessionRef = useRef<SSHSession | null>(null);
  /** xterm WebView must be ready before injectJavaScript; buffer PTY bytes until then. */
  const terminalReadyRef = useRef(false);
  const pendingShellChunksRef = useRef<Uint8Array[]>([]);

  const [connecting, setConnecting] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeModifiers, setActiveModifiers] = useState<ShellModifier[]>([]);

  const sendToRemote = useCallback(
    (bytes: Uint8Array) => {
      const payload = applyShellModifiers(bytes, activeModifiers);
      sessionRef.current?.sendBytes(payload).catch(() => {});
    },
    [activeModifiers],
  );

  useEffect(() => {
    if (!launch) {
      setError('Session expired or missing. Connect again from Hosts.');
      setConnecting(false);
      return;
    }

    const { host, port, username, password: paramPassword, privateKey: paramKey, connectionId } =
      launch;

    let cancelled = false;
    const session = new SSHSession();
    sessionRef.current = session;

    (async () => {
      try {
        let password = paramPassword;
        let privateKey = paramKey;
        if (connectionId) {
          const pwd = await ConnectionSecrets.loadPassword(connectionId);
          const pk = await ConnectionSecrets.loadPrivateKey(connectionId);
          password = pwd ?? undefined;
          privateKey = pk ?? undefined;
        }

        if (!password && !privateKey) {
          throw new Error('No credentials available for this connection.');
        }

        upsertShellSession({
          id: sessionId,
          host,
          port,
          username,
          status: 'connecting',
        });

        await session.connect(host, port, username, password, privateKey);

        if (cancelled) {
          return;
        }

        await session.startInteractiveShell(chunk => {
          if (cancelled) {
            return;
          }
          const bytes = nativeStringToBytes(chunk);
          if (!terminalReadyRef.current) {
            pendingShellChunksRef.current.push(bytes);
            return;
          }
          xtermRef.current?.write(bytes);
        });

        if (cancelled) {
          return;
        }

        setConnecting(false);
        upsertShellSession({
          id: sessionId,
          host,
          port,
          username,
          status: 'connected',
        });
      } catch (e: unknown) {
        if (cancelled) {
          return;
        }
        const msg = e instanceof Error ? e.message : String(e);
        setError(msg);
        setConnecting(false);
        upsertShellSession({
          id: sessionId,
          host,
          port,
          username,
          status: 'error',
          error: msg,
        });
        Alert.alert('Connection failed', msg);
      }
    })();

    return () => {
      cancelled = true;
      terminalReadyRef.current = false;
      pendingShellChunksRef.current = [];
      session.disconnect();
      sessionRef.current = null;
      removeShellSession(sessionId);
      unregisterSessionLaunch(sessionId);
    };
  }, [
    launch,
    sessionId,
    upsertShellSession,
    removeShellSession,
    unregisterSessionLaunch,
  ]);

  const handleClose = useCallback(() => {
    sessionRef.current?.disconnect();
    sessionRef.current = null;
    removeShellSession(sessionId);
    unregisterSessionLaunch(sessionId);
    navigation.goBack();
  }, [navigation, removeShellSession, unregisterSessionLaunch, sessionId]);

  if (!launch && !connecting && error) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: chrome.background }]}>
        <View style={styles.errBox}>
          <Text style={styles.errText}>{error}</Text>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backLink}>
            <Text style={{ color: chrome.accent }}>Go back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const toolbarColors = {
    barBg: chrome.surface,
    keyBg: theme === 'dark' ? '#2a2a2a' : '#e5e5ea',
    keyText: chrome.text,
    keyActive: chrome.accent,
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: chrome.background }]} edges={['top']}>
      <View style={[styles.header, { borderBottomColor: chrome.border, backgroundColor: chrome.surface }]}>
        <TouchableOpacity onPress={handleClose} style={styles.headerBtn}>
          <Text style={[styles.backText, { color: chrome.danger }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: chrome.text }]} numberOfLines={1}>
          {launch ? `${launch.username}@${launch.host}` : '…'}
        </Text>
        <TouchableOpacity onPress={handleClose} style={styles.headerBtn}>
          <Text style={[styles.closeText, { color: chrome.danger }]}>✕ Close</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={styles.body}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}>
        {error && !connecting && launch && (
          <View style={styles.errBox}>
            <Text style={styles.errText}>{error}</Text>
          </View>
        )}

        <View style={styles.termWrap}>
          <XtermJsWebView
            ref={xtermRef}
            style={styles.term}
            xtermOptions={{
              theme: xtermTheme,
              fontSize: terminalFontSize,
              fontFamily: Platform.OS === 'ios' ? 'Menlo, monospace' : 'monospace',
            }}
            onInitialized={() => {
              terminalReadyRef.current = true;
              const pending = pendingShellChunksRef.current;
              if (pending.length > 0) {
                pendingShellChunksRef.current = [];
                xtermRef.current?.writeMany(pending);
              }
              xtermRef.current?.fit();
              xtermRef.current?.focus();
            }}
            onData={data => {
              sendToRemote(stringToUtf8Bytes(data));
            }}
            autoFit
          />
        </View>

        <TerminalKeyboardToolbar
          activeModifiers={activeModifiers}
          onChangeModifiers={setActiveModifiers}
          onPresetBytes={sendToRemote}
          colors={toolbarColors}
        />

        {connecting && (
          <View style={[styles.overlay, { backgroundColor: chrome.background }]}>
            <ActivityIndicator size="large" color={chrome.accent} />
            <Text style={[styles.overlayText, { color: chrome.textMuted }]}>Connecting…</Text>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  body: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerBtn: { padding: 8 },
  backText: { fontSize: 20, fontWeight: 'bold' },
  closeText: { fontSize: 14, fontWeight: '600' },
  title: { flex: 1, fontSize: 14, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  termWrap: { flex: 1, backgroundColor: '#0c0c0c' },
  term: { flex: 1 },
  errBox: { padding: 12 },
  errText: { color: '#ff5555' },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlayText: { marginTop: 12, fontSize: 16 },
  backLink: { marginTop: 16 },
});

export default ShellDetailScreen;
