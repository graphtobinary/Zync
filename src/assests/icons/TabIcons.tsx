import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

type IconProps = {
  color: string;
  size?: number;
};

function IconCanvas({
  size = 22,
  children,
}: React.PropsWithChildren<{ size?: number }>) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {children}
    </Svg>
  );
}

export function HostsIcon({ color, size }: IconProps) {
  return (
    <IconCanvas size={size}>
      <Path
        d="M4 11.5L12 5L20 11.5"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M6.5 10.5V19H17.5V10.5"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Rect
        x={10}
        y={14}
        width={4}
        height={5}
        rx={1}
        stroke={color}
        strokeWidth={1.7}
      />
    </IconCanvas>
  );
}

export function SettingsIcon({ color, size }: IconProps) {
  return (
    <IconCanvas size={size}>
      <Path
        d="M12 8.8A3.2 3.2 0 1 0 12 15.2A3.2 3.2 0 1 0 12 8.8Z"
        stroke={color}
        strokeWidth={2}
      />
      <Path
        d="M12 3.8V6M12 18V20.2M5.64 6.46L7.2 8.02M16.8 19.2L18.36 17.64M3.8 12H6M18 12H20.2M5.64 17.54L7.2 15.98M16.8 8.02L18.36 6.46"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </IconCanvas>
  );
}
