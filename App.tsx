import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'react-native';
import { hideSplash } from 'react-native-splash-view';

import MainTabs from './src/navigation/MainTabs';
import ShellDetailScreen from './src/screens/ShellDetailScreen';
import { useZyncStore } from './src/store/useZyncStore';

export type RootStackParamList = {
  MainTabs: undefined;
  ShellDetail: { sessionId: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

function App(): React.JSX.Element {
  const theme = useZyncStore(s => s.theme);

  useEffect(() => {
    const t = setTimeout(() => hideSplash(), 800);
    return () => clearTimeout(t);
  }, []);

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <StatusBar
          barStyle={theme === 'dark' ? 'light-content' : 'dark-content'}
          backgroundColor={theme === 'dark' ? '#121212' : '#f2f2f7'}
        />
        <Stack.Navigator
          initialRouteName="MainTabs"
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: theme === 'dark' ? '#121212' : '#f2f2f7' },
          }}>
          <Stack.Screen name="MainTabs" component={MainTabs} />
          <Stack.Screen name="ShellDetail" component={ShellDetailScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

export default App;
