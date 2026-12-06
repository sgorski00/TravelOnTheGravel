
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

import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiHttpError } from '@/features/auth/auth-api';

import { changeMyPassword } from '../password-api';

type ChangePasswordFormProps = {
  accessToken: string;
  onCancel: () => void;
  onSuccess: () => void;
};

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiHttpError) {
    switch (error.status) {
      case 401:
        return 'Sesja wygasła. Zaloguj się ponownie.';
      case 403:
        return 'Nie masz uprawnień do zmiany hasła.';
      default:
        return `Błąd serwera (${error.status}).`;
    }
  }

  if (error instanceof TypeError) {
    return 'Nie można połączyć się z serwerem.';
  }

  return error instanceof Error
    ? error.message
    : 'Nie udało się zmienić hasła.';
}

export default function ChangePasswordForm({
  accessToken,
  onCancel,
  onSuccess,
}: ChangePasswordFormProps) {
  const [currentPassword, setCurrentPassword] =
    useState('');

  const [newPassword, setNewPassword] =
    useState('');

  const [
    newPasswordConfirmation,
    setNewPasswordConfirmation,
  ] = useState('');

  const [isSaving, setIsSaving] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  function resetForm() {
    setCurrentPassword('');
    setNewPassword('');
    setNewPasswordConfirmation('');
    setError(null);
  }

  function handleCancel() {
    if (isSaving) {
      return;
    }

    resetForm();
    onCancel();
  }

  async function handleSubmit() {
    if (isSaving) {
      return;
    }

    setError(null);

    if (!currentPassword) {
      setError('Wprowadź obecne hasło.');
      return;
    }

    if (!newPassword) {
      setError('Wprowadź nowe hasło.');
      return;
    }

    if (newPassword.length < 8) {
      setError(
        'Nowe hasło musi mieć co najmniej 8 znaków.'
      );
      return;
    }

    if (!newPasswordConfirmation) {
      setError('Potwierdź nowe hasło.');
      return;
    }

    if (newPassword !== newPasswordConfirmation) {
      setError(
        'Nowe hasło i potwierdzenie muszą być identyczne.'
      );
      return;
    }

    if (newPassword === currentPassword) {
      setError(
        'Nowe hasło musi różnić się od obecnego.'
      );
      return;
    }

    setIsSaving(true);

    try {
      await changeMyPassword(accessToken, {
        currentPassword,
        newPassword,
        newPasswordConfirmation,
      });
    } catch (err) {
      setError(getErrorMessage(err));
      setIsSaving(false);
      return;
    }

    resetForm();
    setIsSaving(false);
    onSuccess();
  }

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top', 'bottom', 'left', 'right']}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={
          Platform.OS === 'ios'
            ? 'padding'
            : undefined
        }
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Pressable
            onPress={handleCancel}
            disabled={isSaving}
            accessibilityRole="button"
            accessibilityLabel="Wróć do profilu"
          >
            <Text style={styles.backButton}>
              ← Wróć do profilu
            </Text>
          </Pressable>

          <Text style={styles.title}>
            Zmiana hasła
          </Text>

          <Text style={styles.subtitle}>
            Podaj swoje obecne hasło, a następnie
            ustaw nowe. Po zmianie hasła konieczne
            będzie ponowne zalogowanie.
          </Text>

          <View style={styles.infoBox}>
            <Text style={styles.infoText}>
              Nowe hasło musi mieć co najmniej
              8 znaków.
            </Text>
          </View>

          <Text style={styles.label}>
            Obecne hasło
          </Text>

          <TextInput
            style={styles.input}
            value={currentPassword}
            onChangeText={(value) => {
              setCurrentPassword(value);
              setError(null);
            }}
            placeholder="Wprowadź obecne hasło"
            placeholderTextColor="#94A3B8"
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            editable={!isSaving}
            accessibilityLabel="Obecne hasło"
          />

          <Text style={styles.label}>
            Nowe hasło
          </Text>

          <TextInput
            style={styles.input}
            value={newPassword}
            onChangeText={(value) => {
              setNewPassword(value);
              setError(null);
            }}
            placeholder="Wprowadź nowe hasło"
            placeholderTextColor="#94A3B8"
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            editable={!isSaving}
            accessibilityLabel="Nowe hasło"
          />

          <Text style={styles.label}>
            Potwierdź nowe hasło
          </Text>

          <TextInput
            style={styles.input}
            value={newPasswordConfirmation}
            onChangeText={(value) => {
              setNewPasswordConfirmation(value);
              setError(null);
            }}
            placeholder="Powtórz nowe hasło"
            placeholderTextColor="#94A3B8"
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            editable={!isSaving}
            accessibilityLabel="Potwierdzenie nowego hasła"
            onSubmitEditing={() => void handleSubmit()}
          />

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>
                {error}
              </Text>
            </View>
          )}

          <Pressable
            style={[
              styles.submitButton,
              isSaving && styles.disabledButton,
            ]}
            disabled={isSaving}
            onPress={() => void handleSubmit()}
            accessibilityRole="button"
            accessibilityLabel="Zmień hasło"
          >
            {isSaving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitButtonText}>
                Zmień hasło
              </Text>
            )}
          </Pressable>

          <Pressable
            style={styles.cancelButton}
            onPress={handleCancel}
            disabled={isSaving}
            accessibilityRole="button"
          >
            <Text style={styles.cancelButtonText}>
              Anuluj
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    padding: 20,
    paddingBottom: 48,
    flexGrow: 1,
  },
  backButton: {
    color: '#2563EB',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 26,
  },
  title: {
    fontSize: 27,
    fontWeight: '700',
    color: '#0F172A',
  },
  subtitle: {
    color: '#64748B',
    fontSize: 14,
    lineHeight: 23,
    marginTop: 10,
    marginBottom: 24,
  },
  infoBox: {
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 26,
  },
  infoText: {
    color: '#1D4ED8',
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '600',
  },
  label: {
    color: '#334155',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 9,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 14,
    fontSize: 15,
    color: '#0F172A',
    marginBottom: 23,
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    padding: 15,
    marginBottom: 22,
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 14,
    lineHeight: 21,
  },
  submitButton: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  cancelButton: {
    alignItems: 'center',
    paddingVertical: 17,
    marginTop: 12,
  },
  cancelButtonText: {
    color: '#475569',
    fontSize: 15,
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.5,
  },
});
