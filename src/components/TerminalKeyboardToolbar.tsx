import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { altModifier, ctrlModifier, type ShellModifier } from '../lib/sshModifiers';

type PresetKey =
  | 'esc'
  | 'slash'
  | 'pipe'
  | 'home'
  | 'up'
  | 'end'
  | 'pgup'
  | 'pgdn'
  | 'tab'
  | 'ctrl'
  | 'alt'
  | 'left'
  | 'down'
  | 'right';

const PRESETS: Record<
  PresetKey,
  | { kind: 'bytes'; label: string; bytes: Uint8Array }
  | { kind: 'modifier'; label: string; modifier: ShellModifier }
> = {
  esc: { kind: 'bytes', label: 'ESC', bytes: new Uint8Array([27]) },
  slash: { kind: 'bytes', label: '/', bytes: new Uint8Array([47]) },
  pipe: { kind: 'bytes', label: '|', bytes: new Uint8Array([124]) },
  home: { kind: 'bytes', label: 'HOME', bytes: new Uint8Array([27, 91, 72]) },
  end: { kind: 'bytes', label: 'END', bytes: new Uint8Array([27, 91, 70]) },
  pgup: { kind: 'bytes', label: 'PGUP', bytes: new Uint8Array([27, 91, 53, 126]) },
  pgdn: { kind: 'bytes', label: 'PGDN', bytes: new Uint8Array([27, 91, 54, 126]) },
  tab: { kind: 'bytes', label: 'TAB', bytes: new Uint8Array([9]) },
  left: { kind: 'bytes', label: '←', bytes: new Uint8Array([27, 91, 68]) },
  up: { kind: 'bytes', label: '↑', bytes: new Uint8Array([27, 91, 65]) },
  down: { kind: 'bytes', label: '↓', bytes: new Uint8Array([27, 91, 66]) },
  right: { kind: 'bytes', label: '→', bytes: new Uint8Array([27, 91, 67]) },
  ctrl: { kind: 'modifier', label: 'CTRL', modifier: ctrlModifier },
  alt: { kind: 'modifier', label: 'ALT', modifier: altModifier },
};

export type Props = {
  activeModifiers: ShellModifier[];
  onChangeModifiers: (mods: ShellModifier[]) => void;
  onPresetBytes: (bytes: Uint8Array) => void;
  colors: {
    barBg: string;
    keyBg: string;
    keyText: string;
    keyActive: string;
  };
};

export function TerminalKeyboardToolbar({
  activeModifiers,
  onChangeModifiers,
  onPresetBytes,
  colors,
}: Props) {
  const row1: PresetKey[] = ['esc', 'slash', 'pipe', 'home', 'up', 'end', 'pgup'];
  const row2: PresetKey[] = ['tab', 'ctrl', 'alt', 'left', 'down', 'right', 'pgdn'];

  const renderKey = (key: PresetKey) => {
    const def = PRESETS[key];
    if (def.kind === 'modifier') {
      const active = activeModifiers.some(m => m.id === def.modifier.id);
      return (
        <TouchableOpacity
          key={key}
          style={[styles.key, { backgroundColor: active ? colors.keyActive : colors.keyBg }]}
          onPress={() => {
            onChangeModifiers(
              active
                ? activeModifiers.filter(m => m.id !== def.modifier.id)
                : [...activeModifiers, def.modifier],
            );
          }}>
          <Text
            style={[
              styles.keyText,
              active ? styles.keyTextModifierOn : { color: colors.keyText },
            ]}>
            {def.label}
          </Text>
        </TouchableOpacity>
      );
    }
    return (
      <TouchableOpacity
        key={key}
        style={[styles.key, { backgroundColor: colors.keyBg }]}
        onPress={() => onPresetBytes(new Uint8Array(def.bytes))}>
        <Text style={[styles.keyText, { color: colors.keyText }]}>{def.label}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.wrap, { backgroundColor: colors.barBg }]}>
      <View style={styles.row}>{row1.map(renderKey)}</View>
      <View style={styles.row}>{row2.map(renderKey)}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#444',
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 4,
    marginBottom: 4,
  },
  key: {
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 6,
    minWidth: 40,
    alignItems: 'center',
  },
  keyText: {
    fontSize: 11,
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  keyTextModifierOn: {
    color: '#ffffff',
  },
});
