
import { useState } from 'react';

import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ApiHttpError } from '@/features/auth/auth-api';
import { useAuth } from '@/features/auth/auth-context';

export default function LoginScreen() {
  const { signIn } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  async function handleLogin() {
    if (isSubmitting) {
      return;
    }

    if (!email.trim() || !password) {
      setErrorMessage('Wpisz adres e-mail i hasło.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    try {
      await signIn(email.trim(), password);
    } catch (error) {
      if (error instanceof ApiHttpError) {
        if (error.status === 401) {
          setErrorMessage('Nieprawidłowy e-mail lub hasło.');
        } else if (error.status === 403) {
          setErrorMessage('Brak dostępu do tego konta.');
        } else {
          setErrorMessage(
            `Błąd serwera (${error.status}). Spróbuj ponownie.`
          );
        }
      } else {
        setErrorMessage(
          'Nie udało się połączyć z serwerem. Sprawdź połączenie z API.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          <Text style={styles.brand}>TravelOnTheGravel</Text>

          <Text style={styles.title}>
            Witaj ponownie!
          </Text>

          <Text style={styles.subtitle}>
            Zaloguj się, aby zarządzać swoimi podróżami.
          </Text>

          <Text style={styles.label}>Adres e-mail</Text>

          <TextInput
            style={styles.input}
            placeholder="np. jan@example.com"
            placeholderTextColor="#94A3B8"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            value={email}
            onChangeText={setEmail}
            editable={!isSubmitting}
          />

          <Text style={styles.label}>Hasło</Text>

          <TextInput
            style={styles.input}
            placeholder="Wprowadź hasło"
            placeholderTextColor="#94A3B8"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            editable={!isSubmitting}
            onSubmitEditing={() => void handleLogin()}
          />

          {errorMessage ? (
            <Text style={styles.error}>
              {errorMessage}
            </Text>
          ) : null}

          <Pressable
            style={[
              styles.button,
              isSubmitting && styles.buttonDisabled,
            ]}
            disabled={isSubmitting}
            onPress={() => void handleLogin()}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>
                Zaloguj się
              </Text>
            )}
          </Pressable>

          <Text style={styles.hint}>
            Użyj konta zarejestrowanego w TravelOnTheGravel.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 48,
  },
  card: {
    width: '100%',
    maxWidth: 430,
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
  },
  brand: {
    fontSize: 17,
    fontWeight: '700',
    color: '#2563EB',
    textAlign: 'center',
    marginBottom: 28,
  },
  title: {
    fontSize: 27,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    color: '#64748B',
    marginBottom: 28,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 8,
  },
  input: {
    height: 50,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 14,
    marginBottom: 18,
    fontSize: 15,
    color: '#0F172A',
  },
  error: {
    color: '#B91C1C',
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 16,
  },
  button: {
    height: 52,
    backgroundColor: '#2563EB',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  hint: {
    color: '#94A3B8',
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 22,
  },
});
