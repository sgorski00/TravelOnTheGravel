
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
} from 'expo-router';

import {
  ActivityIndicator,
  StyleSheet,
  View,
} from 'react-native';

import { useColorScheme } from 'react-native';

import {
  AuthProvider,
  useAuth,
} from '@/features/auth/auth-context';

function RootNavigator() {
  const { user, isLoading } = useAuth();

  return (
    <View style={styles.container}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={user !== null}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>

        <Stack.Protected guard={user === null}>
          <Stack.Screen name="login" />
        </Stack.Protected>

        <Stack.Screen name="forgot-password" />
        <Stack.Screen name="reset-password" />
      </Stack>

      {isLoading ? (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator
            size="large"
            color="#2563EB"
          />
        </View>
      ) : null}
    </View>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider
      value={
        colorScheme === 'dark'
          ? DarkTheme
          : DefaultTheme
      }
    >
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
});
