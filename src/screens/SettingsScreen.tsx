import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useZyncStore, type ThemeMode } from '../store/useZyncStore';
import { getChromeColors } from '../theme/appTheme';

const FONT_MIN = 8;
const FONT_MAX = 32;

const SettingsScreen: React.FC = () => {
  const theme = useZyncStore(s => s.theme);
  const setTheme = useZyncStore(s => s.setTheme);
  const terminalFontSize = useZyncStore(s => s.terminalFontSize);
  const setTerminalFontSize = useZyncStore(s => s.setTerminalFontSize);
  const chrome = getChromeColors(theme);

  const [fontDraft, setFontDraft] = useState(String(terminalFontSize));

  useEffect(() => {
    setFontDraft(String(terminalFontSize));
  }, [terminalFontSize]);

  const commitClamped = useCallback(
    (n: number) => {
      const clamped = Math.min(FONT_MAX, Math.max(FONT_MIN, Math.round(n)));
      setTerminalFontSize(clamped);
      setFontDraft(String(clamped));
    },
    [setTerminalFontSize],
  );

  const cycleTheme = () => {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: chrome.background }]} edges={['top']}>
      <Text style={[styles.header, { color: chrome.text }]}>Settings</Text>

      <View style={[styles.card, { backgroundColor: chrome.surface, borderColor: chrome.border }]}>
        <Text style={[styles.label, { color: chrome.textMuted }]}>Appearance</Text>
        <TouchableOpacity style={styles.rowBtn} onPress={cycleTheme}>
          <Text style={[styles.rowText, { color: chrome.text }]}>Theme</Text>
          <Text style={[styles.value, { color: chrome.accent }]}>{theme === 'dark' ? 'Dark' : 'Light'}</Text>
        </TouchableOpacity>

        <Text style={[styles.label, styles.labelSpaced, { color: chrome.textMuted }]}>Terminal font size</Text>
        <View style={styles.fontRow}>
          <TouchableOpacity
            style={[styles.stepBtn, { borderColor: chrome.border }]}
            onPress={() => commitClamped(terminalFontSize - 1)}
            disabled={terminalFontSize <= FONT_MIN}
            accessibilityLabel="Decrease font size">
            <Text style={[styles.stepBtnText, { color: chrome.accent }]}>−</Text>
          </TouchableOpacity>
          <TextInput
            style={[styles.input, { color: chrome.text, borderColor: chrome.border }]}
            value={fontDraft}
            onChangeText={t => {
              const cleaned = t.replace(/[^0-9]/g, '');
              setFontDraft(cleaned);
              const n = parseInt(cleaned, 10);
              if (!Number.isNaN(n) && n >= FONT_MIN && n <= FONT_MAX) {
                setTerminalFontSize(n);
              }
            }}
            onBlur={() => {
              const n = parseInt(fontDraft, 10);
              if (fontDraft === '' || Number.isNaN(n)) {
                commitClamped(terminalFontSize);
                return;
              }
              commitClamped(n);
            }}
            keyboardType="number-pad"
            selectTextOnFocus
            accessibilityLabel="Terminal font size in points"
          />
          <TouchableOpacity
            style={[styles.stepBtn, { borderColor: chrome.border }]}
            onPress={() => commitClamped(terminalFontSize + 1)}
            disabled={terminalFontSize >= FONT_MAX}
            accessibilityLabel="Increase font size">
            <Text style={[styles.stepBtnText, { color: chrome.accent }]}>+</Text>
          </TouchableOpacity>
        </View>
        <Text style={[styles.hint, { color: chrome.textMuted }]}>
          Between {FONT_MIN} and {FONT_MAX} pt (applies to open terminals)
        </Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { fontSize: 22, fontWeight: 'bold', padding: 16 },
  card: {
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  label: { fontSize: 13, marginBottom: 8, fontWeight: '600' },
  labelSpaced: { marginTop: 16 },
  rowBtn: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  rowText: { fontSize: 16 },
  value: { fontSize: 16, fontWeight: '600' },
  fontRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepBtn: {
    width: 44,
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepBtnText: { fontSize: 22, fontWeight: '600', lineHeight: 24 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    textAlign: 'center',
  },
  hint: { fontSize: 12, marginTop: 6 },
});

export default SettingsScreen;
