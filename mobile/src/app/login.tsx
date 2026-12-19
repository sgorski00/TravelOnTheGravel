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

import { getLoginErrorMessage } from '@/lib/api-errors';
import {
  ApiHttpError,
  registerRequest,
} from '@/features/auth/auth-api';
import { useAuth } from '@/features/auth/auth-context';

export default function LoginScreen() {
  const { signIn } = useAuth();

  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  async function handleSubmit() {
    if (isSubmitting) {
      return;
    }

    if (
      !email.trim() ||
      !password ||
      (isRegistering && (!username.trim() || !passwordConfirmation))
    ) {
      setErrorMessage(
        isRegistering
          ? 'Wypełnij wszystkie wymagane pola.'
          : 'Wpisz adres e-mail i hasło.'
      );
      return;
    }

    if (isRegistering && password.length < 8) {
      setErrorMessage('Hasło musi mieć co najmniej 8 znaków.');
      return;
    }

    if (isRegistering && password !== passwordConfirmation) {
      setErrorMessage('Hasła muszą być takie same.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');
    let accountCreated = false;

    try {
      if (isRegistering) {
        await registerRequest(
          email.trim(),
          username.trim(),
          password,
          passwordConfirmation
        );
        accountCreated = true;
      }

      await signIn(email.trim(), password);
    } catch (error) {
      if (accountCreated) {
        setIsRegistering(false);
        setErrorMessage(
          'Konto utworzone, ale nie udało się zalogować. Zaloguj się nowymi danymi.'
        );
      } else if (isRegistering) {
        if (error instanceof ApiHttpError) {
          if (error.status === 409) {
            setErrorMessage(
              'Ten e-mail lub nazwa użytkownika są już zajęte.'
            );
          } else if (error.status === 400) {
            setErrorMessage('Sprawdź poprawność wprowadzonych danych.');
          } else {
            setErrorMessage(
              `Błąd serwera (${error.status}). Spróbuj ponownie.`
            );
          }
        } else {
          setErrorMessage(
            'Nie udało się utworzyć konta. Sprawdź połączenie z API.'
          );
        }
      } else {
        setErrorMessage(getLoginErrorMessage(error));
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  function toggleMode() {
    setIsRegistering(!isRegistering);
    setErrorMessage('');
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
            {isRegistering ? 'Załóż konto' : 'Witaj ponownie!'}
          </Text>

          <Text style={styles.subtitle}>
            {isRegistering
              ? 'Utwórz konto, aby zacząć prowadzić dziennik podróży.'
              : 'Zaloguj się, aby zarządzać swoimi podróżami.'}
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

          {isRegistering ? (
            <>
              <Text style={styles.label}>Nazwa użytkownika</Text>

              <TextInput
                style={styles.input}
                placeholder="Wybierz nazwę użytkownika"
                placeholderTextColor="#94A3B8"
                autoCapitalize="none"
                autoCorrect={false}
                value={username}
                onChangeText={setUsername}
                editable={!isSubmitting}
              />
            </>
          ) : null}

          <Text style={styles.label}>Hasło</Text>

          <TextInput
            style={styles.input}
            placeholder={
              isRegistering ? 'Wybierz hasło' : 'Wprowadź hasło'
            }
            placeholderTextColor="#94A3B8"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            editable={!isSubmitting}
            onSubmitEditing={() => void handleSubmit()}
          />

          {isRegistering ? (
            <>
              <Text style={styles.label}>Powtórz hasło</Text>

              <TextInput
                style={styles.input}
                placeholder="Wpisz ponownie hasło"
                placeholderTextColor="#94A3B8"
                secureTextEntry
                value={passwordConfirmation}
                onChangeText={setPasswordConfirmation}
                editable={!isSubmitting}
                onSubmitEditing={() => void handleSubmit()}
              />
            </>
          ) : (
            <Link href="/forgot-password" asChild>
              <Pressable style={styles.forgotPasswordLink}>
                <Text style={styles.forgotPasswordText}>
                  Nie pamiętam hasła
                </Text>
              </Pressable>
            </Link>
          )}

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
            onPress={() => void handleSubmit()}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>
                {isRegistering ? 'Utwórz konto' : 'Zaloguj się'}
              </Text>
            )}
          </Pressable>

          <Pressable
            accessibilityRole="button"
            disabled={isSubmitting}
            onPress={toggleMode}
          >
            <Text style={styles.modeToggle}>
              {isRegistering
                ? 'Masz już konto? Zaloguj się'
                : 'Nie masz konta? Zarejestruj się'}
            </Text>
          </Pressable>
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
  forgotPasswordLink: {
    alignSelf: 'flex-end',
    marginTop: -8,
    marginBottom: 16,
  },
  forgotPasswordText: {
    color: '#2563EB',
    fontSize: 14,
    fontWeight: '600',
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
  modeToggle: {
    color: '#2563EB',
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 24,
  },
});
