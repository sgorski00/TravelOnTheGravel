import { Link, useLocalSearchParams } from 'expo-router';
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

import {
  ApiHttpError,
  confirmPasswordReset,
} from '@/features/auth/auth-api';
import { useAuth } from '@/features/auth/auth-context';

export default function ResetPasswordScreen() {
  const { token: tokenParam } = useLocalSearchParams<{
    token?: string | string[];
  }>();
  const token = typeof tokenParam === 'string' ? tokenParam.trim() : '';
  const { user, signOut } = useAuth();

  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [sessionWarning, setSessionWarning] = useState('');
  const [isTokenInvalid, setIsTokenInvalid] = useState(false);

  async function handleSubmit() {
    if (isSubmitting) {
      return;
    }

    if (!token) {
      setErrorMessage('Brak tokenu resetującego w linku.');
      return;
    }

    if (!password || !passwordConfirmation) {
      setErrorMessage('Wypełnij oba pola hasła.');
      return;
    }

    if (password.length < 8) {
      setErrorMessage('Hasło musi mieć co najmniej 8 znaków.');
      return;
    }

    if (password !== passwordConfirmation) {
      setErrorMessage('Hasła muszą być takie same.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');
    setSessionWarning('');
    setIsTokenInvalid(false);

    try {
      await confirmPasswordReset(
        token,
        password,
        passwordConfirmation
      );
      setSuccessMessage(
        'Hasło zostało zmienione. Zaloguj się przy użyciu nowego hasła.'
      );

      if (user) {
        try {
          await signOut();
        } catch {
          setSessionWarning(
            'Hasło zmieniono, ale nie udało się zakończyć bieżącej sesji. Wyloguj się ręcznie.'
          );
        }
      }
    } catch (error) {
      if (error instanceof ApiHttpError) {
        if (error.status === 400) {
          setIsTokenInvalid(true);
          setErrorMessage(
            'Link resetujący jest nieprawidłowy lub wygasł. Poproś o nowy link.'
          );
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

          <Text style={styles.title}>Ustaw nowe hasło</Text>

          <Text style={styles.subtitle}>
            Wprowadź nowe hasło do swojego konta.
          </Text>

          {!token ? (
            <>
              <Text style={styles.error}>
                Link nie zawiera tokenu resetującego.
              </Text>
              <Link href="/forgot-password" asChild>
                <Pressable style={styles.backLink}>
                  <Text style={styles.backLinkText}>
                    Poproś o nowy link
                  </Text>
                </Pressable>
              </Link>
            </>
          ) : successMessage ? (
            <Text style={styles.success}>{successMessage}</Text>
          ) : isTokenInvalid ? (
            <>
              <Text style={styles.error}>{errorMessage}</Text>
              <Link href="/forgot-password" asChild>
                <Pressable style={styles.backLink}>
                  <Text style={styles.backLinkText}>
                    Poproś o nowy link
                  </Text>
                </Pressable>
              </Link>
            </>
          ) : (
            <>
              <Text style={styles.label}>Nowe hasło</Text>

              <TextInput
                style={styles.input}
                placeholder="Co najmniej 8 znaków"
                placeholderTextColor="#94A3B8"
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                value={password}
                onChangeText={setPassword}
                editable={!isSubmitting}
              />

              <Text style={styles.label}>Potwierdź nowe hasło</Text>

              <TextInput
                style={styles.input}
                placeholder="Wpisz hasło ponownie"
                placeholderTextColor="#94A3B8"
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                value={passwordConfirmation}
                onChangeText={setPasswordConfirmation}
                editable={!isSubmitting}
                onSubmitEditing={() => void handleSubmit()}
              />

              {errorMessage ? (
                <Text style={styles.error}>{errorMessage}</Text>
              ) : null}

              {sessionWarning ? (
                <Text style={styles.warning}>{sessionWarning}</Text>
              ) : null}

              <Pressable
                style={[
                  styles.button,
                  isSubmitting && styles.buttonDisabled,
                ]}
                disabled={isSubmitting}
                onPress={() => void handleSubmit()}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.buttonText}>Zmień hasło</Text>
                )}
              </Pressable>
            </>
          )}

          {successMessage ? (
            <Link href="/login" asChild>
              <Pressable style={styles.backLink}>
                <Text style={styles.backLinkText}>
                  Wróć do logowania
                </Text>
              </Pressable>
            </Link>
          ) : null}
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
  success: {
    color: '#15803D',
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 16,
  },
  warning: {
    color: '#A16207',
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
  backLink: {
    alignSelf: 'center',
    marginTop: 22,
  },
  backLinkText: {
    color: '#2563EB',
    fontSize: 14,
    fontWeight: '600',
  },
});
