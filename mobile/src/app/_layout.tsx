import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ToastBanner } from '@/components/ToastBanner';
import { AppProvider } from '@/store/AppProvider';
import { colors } from '@/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'fade',
            contentStyle: { backgroundColor: colors.bg },
          }}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="incident/[id]"
            options={{ animation: 'slide_from_right' }}
          />
        </Stack>
        <ToastBanner />
      </AppProvider>
    </SafeAreaProvider>
  );
}
