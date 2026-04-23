export type ShellModifier = {
  id: string;
  canApplyModifierToBytes: (bytes: Uint8Array) => boolean;
  applyModifierToBytes: (bytes: Uint8Array) => Uint8Array;
  orderPreference: number;
};

const escapeByte = 27;

export const ctrlModifier: ShellModifier = {
  id: 'ctrl',
  orderPreference: 10,
  canApplyModifierToBytes: bytes => {
    const firstByte = bytes[0];
    if (firstByte === undefined) {
      return false;
    }
    return mapByteToCtrl(firstByte) != null;
  },
  applyModifierToBytes: bytes => {
    const firstByte = bytes[0];
    if (firstByte === undefined) {
      return bytes;
    }
    const ctrlByte = mapByteToCtrl(firstByte);
    if (ctrlByte == null) {
      return bytes;
    }
    return new Uint8Array([ctrlByte]);
  },
};

export const altModifier: ShellModifier = {
  id: 'alt',
  orderPreference: 20,
  canApplyModifierToBytes: bytes => bytes.length > 0 && bytes[0] !== escapeByte,
  applyModifierToBytes: bytes => {
    const result = new Uint8Array(bytes.length + 1);
    result[0] = escapeByte;
    result.set(bytes, 1);
    return result;
  },
};

export function mapByteToCtrl(byte: number): number | null {
  if (byte === 32) {
    return 0;
  }
  /* eslint-disable no-bitwise -- control-key mapping */
  const uppercase = byte & 0b1101_1111;
  if (uppercase >= 64 && uppercase <= 95) {
    return uppercase & 0x1f;
  }
  /* eslint-enable no-bitwise */
  if (byte === 63) {
    return 127;
  }
  return null;
}

export function applyShellModifiers(
  bytes: Uint8Array,
  active: ShellModifier[],
): Uint8Array {
  let b = bytes;
  [...active]
    .sort((x, y) => x.orderPreference - y.orderPreference)
    .forEach(m => {
      if (!m.canApplyModifierToBytes(b)) {
        return;
      }
      b = m.applyModifierToBytes(b);
    });
  return b;
}
