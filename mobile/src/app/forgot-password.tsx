import { Link } from 'expo-router';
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
  requestPasswordReset,
} from '@/features/auth/auth-api';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  async function handleSubmit() {
    if (isSubmitting) {
      return;
    }

    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      setErrorMessage('Wpisz adres e-mail.');
      setSuccessMessage('');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      await requestPasswordReset(trimmedEmail);
      setSuccessMessage(
        'Jeśli konto z tym adresem istnieje, wyślemy link do zmiany hasła.'
      );
    } catch (error) {
      if (error instanceof ApiHttpError) {
        if (error.status === 400) {
          setErrorMessage('Wpisz poprawny adres e-mail.');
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

          <Text style={styles.title}>Nie pamiętasz hasła?</Text>

          <Text style={styles.subtitle}>
            Podaj adres e-mail przypisany do konta. Jeśli konto istnieje,
            wyślemy na niego link do ustawienia nowego hasła.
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
            onSubmitEditing={() => void handleSubmit()}
          />

          {errorMessage ? (
            <Text style={styles.error}>{errorMessage}</Text>
          ) : null}

          {successMessage ? (
            <Text style={styles.success}>{successMessage}</Text>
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
              <Text style={styles.buttonText}>Wyślij link</Text>
            )}
          </Pressable>

          <Link href="/login" asChild>
            <Pressable style={styles.backLink}>
              <Text style={styles.backLinkText}>
                Wróć do logowania
              </Text>
            </Pressable>
          </Link>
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
