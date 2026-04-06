import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert, TextInput, FlatList, KeyboardAvoidingView, Platform } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../../App';
import { adaptExecCommandForRemoteShell, sshService } from '../services/SSHService';
import { SafeAreaView } from 'react-native-safe-area-context';

type TerminalScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Terminal'>;
type TerminalScreenRouteProp = RouteProp<RootStackParamList, 'Terminal'>;

type Props = {
  navigation: TerminalScreenNavigationProp;
  route: TerminalScreenRouteProp;
};

interface LogEntry {
  id: string;
  type: 'command' | 'output' | 'error';
  text: string;
}

/** Safe single-quoted string for POSIX sh `cd '...'`. */
function shellSingleQuote(path: string): string {
  return `'${path.replace(/'/g, `'\\''`)}'`;
}

/**
 * `sshService.execute()` runs each command in a new SSH exec session, so the shell
 * has no memory of `cd`. We track the remote cwd and prefix commands so `cd` sticks.
 */
function isCdCommand(cmd: string): boolean {
  return /^\s*cd(?:\s|$)/.test(cmd.trim());
}

function buildRemoteCommand(
  remoteCwd: string | null,
  userCmd: string,
  /** Original user input; used for `cd` detection (adapted commands are never `cd`). */
  originalUserCmd: string
): string {
  const trimmed = userCmd.trim();
  if (!remoteCwd) {
    return trimmed;
  }
  const prefix = `cd ${shellSingleQuote(remoteCwd)} && `;
  if (isCdCommand(originalUserCmd.trim())) {
    return `${prefix}${trimmed} && pwd`;
  }
  return `${prefix}${trimmed}`;
}

const TerminalScreen: React.FC<Props> = ({ navigation, route }) => {
  const { host, port = 22, username, password } = route.params;
  const [connecting, setConnecting] = useState(true);
  const [command, setCommand] = useState('');
  const [history, setHistory] = useState<LogEntry[]>([]);
  const [executing, setExecuting] = useState(false);
  /** Tracks remote working dir across one-off exec channels (see SSHService). */
  const [remoteCwd, setRemoteCwd] = useState<string | null>(null);
  const flatListRef = useRef<FlatList>(null);

  // Helper to check if component is still mounted
  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => { isMountedRef.current = false; };
  }, []);
  const isMounted = () => isMountedRef.current;

  useEffect(() => {
    const connectSSH = async () => {
      try {
        setConnecting(true);
        await sshService.connect(host, port, username, password);
        if (isMounted()) {
          try {
            const initialPwd = await sshService.execute('pwd');
            const p = typeof initialPwd === 'string' ? initialPwd.trim() : '';
            if (p) {
              setRemoteCwd(p);
            }
          } catch {
            /* keep remoteCwd null; commands run without cd prefix */
          }
          setConnecting(false);
          addLog('output', `Connected to ${host}. Ready for commands.`);
        }
      } catch (error: any) {
        if (isMounted()) {
          setConnecting(false);
          Alert.alert('Connection Failed', error.message || 'Unknown error');
          navigation.goBack();
        }
      }
    };

    connectSSH();

    return () => {
      sshService.disconnect();
    };
  }, [host, port, username, password]);

  const addLog = (type: 'command' | 'output' | 'error', text: string) => {
    setHistory(prev => [
      ...prev,
      { id: Date.now().toString() + Math.random(), type, text }
    ]);
  };

  /** Native bridge sometimes returns null or the string "null"; treat as empty output. */
  const formatCommandOutput = (raw: unknown): string => {
    if (raw == null) {
      return '(No output)';
    }
    const s = typeof raw === 'string' ? raw : String(raw);
    const t = s.trim();
    if (t === '' || t === 'null' || t === 'undefined') {
      return '(No output)';
    }
    return s;
  };

  const promptSuffix = remoteCwd
    ? remoteCwd.replace(/^(\/home\/[^/]+)(?=\/|$)/, '~')
    : '~';

  const handleSend = async () => {
    if (!command.trim() || executing) return;

    const cmdToRun = command.trim();
    setCommand('');
    setExecuting(true);
    addLog('command', `${username}@${host}:${promptSuffix}$ ${cmdToRun}`);

    try {
      const adaptedForShell = adaptExecCommandForRemoteShell(cmdToRun);
      const toExecute = buildRemoteCommand(remoteCwd, adaptedForShell, cmdToRun);
      const response = await sshService.execute(toExecute);
      if (isMounted()) {
        if (isCdCommand(cmdToRun)) {
          const raw = formatCommandOutput(response);
          const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(l => l && l !== '(No output)');
          const lastPath = lines[lines.length - 1];
          if (lastPath && lastPath.startsWith('/')) {
            setRemoteCwd(lastPath);
            addLog('output', lastPath);
          } else {
            addLog('output', raw);
          }
        } else {
          addLog('output', formatCommandOutput(response));
        }
      }
    } catch (error: unknown) {
      if (isMounted()) {
        const msg =
          error instanceof Error
            ? error.message
            : typeof error === 'string'
              ? error
              : String(error ?? 'Unknown error');
        addLog('error', `Error: ${msg}`);
      }
    } finally {
      if (isMounted()) {
        setExecuting(false);
        setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
      }
    }
  };

  const renderItem = ({ item }: { item: LogEntry }) => (
    <View style={styles.logItem}>
      <Text style={[
        styles.logText,
        item.type === 'command' && styles.commandText,
        item.type === 'error' && styles.errorText
      ]}>
        {item.text}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={styles.backButtonText}>Exit</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{username}@{host}</Text>
        {executing && <ActivityIndicator size="small" color="#50fa7b" style={{ marginLeft: 8 }} />}
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined} 
        style={styles.keyboardView}
      >
        <FlatList
          ref={flatListRef}
          data={history}
          renderItem={renderItem}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.historyContent}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        />

        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            value={command}
            onChangeText={setCommand}
            placeholder="Type command..."
            placeholderTextColor="#666"
            onSubmitEditing={handleSend}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="send"
            editable={!executing && !connecting}
          />
          <TouchableOpacity 
            style={[styles.sendButton, (executing || connecting) && styles.disabledButton]} 
            onPress={handleSend}
            disabled={executing || connecting}
          >
            <Text style={styles.sendButtonText}>Send</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {connecting && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#50fa7b" />
          <Text style={styles.loadingText}>Establishing SSH Session...</Text>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#000' },
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#1e1e1e', 
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333'
  },
  backButton: { 
    padding: 4,
    marginRight: 16 
  },
  backButtonText: { color: '#ff5555', fontSize: 16, fontWeight: 'bold' },
  headerTitle: { 
    color: '#fff', 
    fontSize: 14, 
    flex: 1, 
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' 
  },
  keyboardView: { flex: 1 },
  historyContent: { padding: 12, paddingBottom: 20 },
  logItem: { marginBottom: 12 },
  logText: { 
    color: '#f8f8f2', 
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', 
    fontSize: 14,
    lineHeight: 20
  },
  commandText: { color: '#50fa7b', fontWeight: 'bold' },
  errorText: { color: '#ff5555' },
  inputBar: { 
    flexDirection: 'row', 
    padding: 12, 
    backgroundColor: '#1e1e1e',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#333'
  },
  input: { 
    flex: 1, 
    backgroundColor: '#000', 
    color: '#fff', 
    borderRadius: 8, 
    paddingHorizontal: 12, 
    paddingVertical: 10,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 16,
    marginRight: 10
  },
  sendButton: { 
    backgroundColor: '#50fa7b', 
    paddingHorizontal: 20, 
    paddingVertical: 10, 
    borderRadius: 8 
  },
  sendButtonText: { color: '#000', fontWeight: 'bold', fontSize: 16 },
  disabledButton: { backgroundColor: '#333' },
  loadingOverlay: { 
    ...StyleSheet.absoluteFillObject, 
    backgroundColor: '#000', 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  loadingText: { 
    color: '#50fa7b', 
    marginTop: 16, 
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 16
  },
});

export default TerminalScreen;
