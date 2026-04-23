import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import SegmentedControl from '@react-native-segmented-control/segmented-control';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useZyncStore } from '../store/useZyncStore';
import { getChromeColors } from '../theme/appTheme';
import type { RootStackParamList } from '../../App';
import type { SavedConnection } from '../types/connection';
import { newConnectionId, newSessionId } from '../lib/id';
import * as ConnectionSecrets from '../storage/connectionSecrets';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const HostsScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const theme = useZyncStore(s => s.theme);
  const savedConnections = useZyncStore(s => s.savedConnections);
  const addSavedConnection = useZyncStore(s => s.addSavedConnection);
  const removeSavedConnection = useZyncStore(s => s.removeSavedConnection);
  const registerSessionLaunch = useZyncStore(s => s.registerSessionLaunch);

  const chrome = getChromeColors(theme);

  const [host, setHost] = useState('');
  const [port, setPort] = useState('22');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [privateKey, setPrivateKey] = useState('');
  const [authIndex, setAuthIndex] = useState(0);

  const connectWithLaunch = useCallback(
    (launch: Parameters<typeof registerSessionLaunch>[1]) => {
      const sessionId = newSessionId();
      registerSessionLaunch(sessionId, launch);
      navigation.navigate('ShellDetail', { sessionId });
    },
    [navigation, registerSessionLaunch],
  );

  const handleConnect = useCallback(() => {
    const p = parseInt(port, 10) || 22;
    if (!host.trim() || !username.trim()) {
      Alert.alert('Required', 'Host and username are required.');
      return;
    }
    if (authIndex === 0 && !password) {
      Alert.alert('Required', 'Enter a password or save a key-based profile.');
      return;
    }
    if (authIndex === 1 && !privateKey.trim()) {
      Alert.alert('Required', 'Paste a private key or pick a key file.');
      return;
    }

    connectWithLaunch({
      host: host.trim(),
      port: p,
      username: username.trim(),
      password: authIndex === 0 ? password : undefined,
      privateKey: authIndex === 1 ? privateKey.trim() : undefined,
    });
  }, [host, port, username, password, privateKey, authIndex, connectWithLaunch]);

  const handleSaveConnection = useCallback(async () => {
    const p = parseInt(port, 10) || 22;
    if (!host.trim() || !username.trim()) {
      Alert.alert('Required', 'Host and username are required.');
      return;
    }
    if (authIndex === 0 && !password) {
      Alert.alert('Required', 'Password is required to save this profile.');
      return;
    }
    if (authIndex === 1 && !privateKey.trim()) {
      Alert.alert('Required', 'Private key is required to save this profile.');
      return;
    }

    const id = newConnectionId();
    const row: SavedConnection = {
      id,
      name: `${username}@${host}`,
      host: host.trim(),
      port: p,
      username: username.trim(),
      authType: authIndex === 0 ? 'password' : 'key',
    };
    addSavedConnection(row);
    try {
      if (authIndex === 0) {
        await ConnectionSecrets.savePassword(id, password);
      } else {
        await ConnectionSecrets.savePrivateKey(id, privateKey.trim());
      }
      Alert.alert('Saved', 'Connection saved securely.');
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Could not save credentials.');
    }
  }, [host, port, username, password, privateKey, authIndex, addSavedConnection]);

  const connectSaved = useCallback(
    (c: SavedConnection) => {
      const sessionId = newSessionId();
      registerSessionLaunch(sessionId, {
        host: c.host,
        port: c.port,
        username: c.username,
        connectionId: c.id,
      });
      navigation.navigate('ShellDetail', { sessionId });
    },
    [navigation, registerSessionLaunch],
  );

  const deleteSaved = useCallback(
    (c: SavedConnection) => {
      Alert.alert('Delete connection', `Remove ${c.username}@${c.host}?`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await ConnectionSecrets.deleteConnectionSecrets(c.id);
            removeSavedConnection(c.id);
          },
        },
      ]);
    },
    [removeSavedConnection],
  );

  const renderSaved = useCallback(
    ({ item }: { item: SavedConnection }) => (
      <View style={[styles.row, { borderColor: chrome.border, backgroundColor: chrome.surface }]}>
        <TouchableOpacity style={styles.rowMain} onPress={() => connectSaved(item)}>
          <Text style={[styles.rowTitle, { color: chrome.text }]} numberOfLines={1}>
            {item.name ?? `${item.username}@${item.host}`}
          </Text>
          <Text style={[styles.rowSub, { color: chrome.textMuted }]}>
            {item.username}@{item.host} · Port {item.port} · {item.authType === 'password' ? 'password' : 'key'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => deleteSaved(item)} style={styles.rowMenu}>
          <Text style={[styles.rowMenuDots, { color: chrome.textMuted }]}>⋯</Text>
        </TouchableOpacity>
      </View>
    ),
    [chrome, connectSaved, deleteSaved],
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: chrome.background }]} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={80}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          style={styles.scrollView}>
          <Text style={[styles.headline, { color: chrome.text }]}>Zync</Text>
          <Text style={[styles.tag, { color: chrome.textMuted }]}>SSH client</Text>

          <View style={[styles.card, { backgroundColor: chrome.surface }]}>
            <Text style={[styles.label, { color: chrome.textMuted }]}>Host</Text>
            <TextInput
              style={[styles.input, { color: chrome.text, borderColor: chrome.border }]}
              placeholder="example.com or 192.168.0.10"
              placeholderTextColor={chrome.textMuted}
              value={host}
              onChangeText={setHost}
              autoCapitalize="none"
              autoCorrect={false}
            />

            <Text style={[styles.label, { color: chrome.textMuted }]}>Port</Text>
            <TextInput
              style={[styles.input, { color: chrome.text, borderColor: chrome.border }]}
              value={port}
              onChangeText={setPort}
              keyboardType="number-pad"
            />

            <Text style={[styles.label, { color: chrome.textMuted }]}>Username</Text>
            <TextInput
              style={[styles.input, { color: chrome.text, borderColor: chrome.border }]}
              placeholder="root"
              placeholderTextColor={chrome.textMuted}
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              autoCorrect={false}
            />

            <Text style={[styles.label, { color: chrome.textMuted }]}>Authentication</Text>
            <SegmentedControl
              values={['Password', 'Private Key']}
              selectedIndex={authIndex}
              onChange={e => setAuthIndex(e.nativeEvent.selectedSegmentIndex)}
              style={styles.segment}
            />

            {authIndex === 0 ? (
              <>
                <Text style={[styles.label, { color: chrome.textMuted }]}>Password</Text>
                <TextInput
                  style={[styles.input, { color: chrome.text, borderColor: chrome.border }]}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                />
              </>
            ) : (
              <>
                <Text style={[styles.label, { color: chrome.textMuted }]}>Private key</Text>
                <TextInput
                  style={[styles.keyInput, { color: chrome.text, borderColor: chrome.border }]}
                  value={privateKey}
                  onChangeText={setPrivateKey}
                  multiline
                  autoCapitalize="none"
                />
              </>
            )}

            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: chrome.accent }]}
              onPress={handleConnect}>
              <Text style={styles.primaryBtnText}>Connect</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.secondaryBtn} onPress={handleSaveConnection}>
              <Text style={[styles.secondaryBtnText, { color: chrome.accent }]}>Save connection</Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.sectionTitle, { color: chrome.textMuted }]}>Saved</Text>
          {savedConnections.length === 0 ? (
            <Text style={[styles.empty, { color: chrome.textMuted }]}>No saved connections yet.</Text>
          ) : (
            savedConnections.map(c => (
              <View key={c.id}>{renderSaved({ item: c })}</View>
            ))
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 8 },
  headline: { fontSize: 28, fontWeight: 'bold' },
  tag: { marginBottom: 16, fontSize: 15 },
  card: { borderRadius: 12, padding: 16 },
  label: { fontSize: 13, marginBottom: 6, marginTop: 10 },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
  keyInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 12,
    minHeight: 100,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  segment: { marginBottom: 8 },
  primaryBtn: {
    marginTop: 20,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#fff', fontSize: 17, fontWeight: 'bold' },
  secondaryBtn: { marginTop: 12, alignItems: 'center', padding: 8 },
  secondaryBtnText: { fontSize: 16, fontWeight: '600' },
  scrollView: { flex: 1 },
  sectionTitle: { marginTop: 20, marginBottom: 8, fontSize: 13, fontWeight: '600' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    marginBottom: 8,
    overflow: 'hidden',
  },
  rowMain: { flex: 1, padding: 12 },
  rowTitle: { fontSize: 16, fontWeight: '600' },
  rowSub: { fontSize: 12, marginTop: 4 },
  rowMenu: { padding: 16 },
  rowMenuDots: { fontSize: 20 },
  empty: { textAlign: 'center', padding: 16 },
});

export default HostsScreen;
