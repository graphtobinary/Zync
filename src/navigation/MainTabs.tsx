import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import HostsScreen from '../screens/HostsScreen';
import SettingsScreen from '../screens/SettingsScreen';
import { useZyncStore } from '../store/useZyncStore';
import { getChromeColors } from '../theme/appTheme';
import { HostsIcon, SettingsIcon } from '../assests/icons/TabIcons';

export type MainTabParamList = {
  Hosts: undefined;
  Settings: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

export default function MainTabs() {
  const theme = useZyncStore(s => s.theme);
  const chrome = getChromeColors(theme);

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: chrome.tabBar,
          borderTopColor: chrome.border,
        },
        tabBarActiveTintColor: chrome.accent,
        tabBarInactiveTintColor: chrome.textMuted,
      }}>
      <Tab.Screen
        name="Hosts"
        component={HostsScreen}
        options={{
          tabBarLabel: 'Hosts',
          tabBarIcon: ({ color, size }) => (
            <HostsIcon color={color} size={Math.max(20, size)} />
          ),
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          tabBarLabel: 'Settings',
          tabBarIcon: ({ color, size }) => (
            <SettingsIcon color={color} size={Math.max(20, size)} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}
