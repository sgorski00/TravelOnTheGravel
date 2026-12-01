import { useState } from 'react';
import { getApiHealth } from '../lib/api';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type ConnectionStatus = 'idle' | 'loading' | 'success' | 'error';

export default function HomeScreen() {
  const [status, setStatus] = useState<ConnectionStatus>('idle');
  const [message, setMessage] = useState(
    'Sprawdź połączenie z serwerem aplikacji.'
  );

  const checkConnection = async () => {
    setStatus('loading');
    setMessage('Sprawdzanie połączenia...');

    try {
      const data = await getApiHealth();

      if (data.status !== 'UP') {
        throw new Error('Backend nie jest gotowy.');
      }

      setStatus('success');
      setMessage('Połączono z API! Status: UP');
    } catch (error) {
      setStatus('error');
      setMessage(
        error instanceof Error
          ? `Błąd połączenia: ${error.message}`
          : 'Nie udało się połączyć z API.'
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.icon}>🌍</Text>

        <Text style={styles.title}>TravelOnTheGravel</Text>

        <Text style={styles.subtitle}>
          Twój osobisty dziennik podróży
        </Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Połączenie z serwerem</Text>

          <Text
            style={[
              styles.message,
              status === 'success' && styles.success,
              status === 'error' && styles.error,
            ]}
          >
            {message}
          </Text>

          <Pressable
            style={[
              styles.button,
              status === 'loading' && styles.buttonDisabled,
            ]}
            onPress={checkConnection}
            disabled={status === 'loading'}
          >
            {status === 'loading' ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>
                Sprawdź połączenie z API
              </Text>
            )}
          </Pressable>
        </View>

        <Text style={styles.footer}>
          React Native + Expo
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  icon: {
    fontSize: 56,
    textAlign: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 30,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 40,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: 12,
  },
  message: {
    color: '#64748B',
    fontSize: 14,
    marginBottom: 24,
  },
  success: {
    color: '#15803D',
  },
  error: {
    color: '#DC2626',
  },
  button: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  footer: {
    textAlign: 'center',
    color: '#94A3B8',
    marginTop: 28,
    fontSize: 12,
  },
});
