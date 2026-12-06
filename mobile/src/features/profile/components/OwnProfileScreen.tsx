
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import {
  ApiHttpError,
  getMyProfile,
} from '@/features/auth/auth-api';

import { useAuth } from '@/features/auth/auth-context';

import ChangePasswordForm from '@/features/profile/components/ChangePasswordForm';

import {
  updateMyProfile,
  type ProfileData,
  type UpdateProfilePayload,
} from '@/features/profile/profile-api';

type ProfileEntry = {
  token: string;
  data: ProfileData;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiHttpError) {
    switch (error.status) {
      case 401:
        return 'Sesja wygasła. Zaloguj się ponownie.';
      case 403:
        return 'Nie masz uprawnień do tej operacji.';
      case 404:
        return 'Nie znaleziono profilu użytkownika.';
      case 409:
        return 'Wystąpił konflikt podczas zapisywania danych.';
      default:
        return `Błąd serwera (${error.status}).`;
    }
  }

  if (error instanceof TypeError) {
    return 'Nie można połączyć się z serwerem.';
  }

  return error instanceof Error
    ? error.message
    : 'Wystąpił nieznany błąd.';
}

export default function ProfileScreen() {
  const {
    accessToken,
    isLoading: isAuthLoading,
    signOut,
  } = useAuth();

  const [profileEntry, setProfileEntry] =
    useState<ProfileEntry | null>(null);

  const [isProfileLoading, setIsProfileLoading] =
    useState(true);

  const [isSigningOut, setIsSigningOut] =
    useState(false);

  const [isEditing, setIsEditing] =
    useState(false);

  const [isChangingPassword, setIsChangingPassword] =
    useState(false);

  const [isSaving, setIsSaving] =
    useState(false);

  const [isSavingVisibility, setIsSavingVisibility] =
    useState(false);

  const [draftUsername, setDraftUsername] =
    useState('');

  const [draftEmail, setDraftEmail] =
    useState('');

  const [error, setError] =
    useState<string | null>(null);

  const [saveError, setSaveError] =
    useState<string | null>(null);

  const [visibilityError, setVisibilityError] =
    useState<string | null>(null);

  const [notice, setNotice] =
    useState<string | null>(null);

  const requestIdRef = useRef(0);
  const visibilitySavingRef = useRef(false);

  const profile =
    accessToken &&
    profileEntry?.token === accessToken
      ? profileEntry.data
      : null;

  const cleanUsername = draftUsername.trim();
  const cleanEmail = draftEmail.trim();

  const hasChanges = Boolean(
    profile &&
    (cleanUsername !== profile.username ||
      cleanEmail !== profile.email)
  );

  const loadProfile = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    setIsProfileLoading(true);
    setError(null);
    setProfileEntry(null);
    setVisibilityError(null);

    if (!accessToken) {
      setIsProfileLoading(false);
      return;
    }

    try {
      const data = await getMyProfile(accessToken);

      if (requestId !== requestIdRef.current) {
        return;
      }

      setProfileEntry({
        token: accessToken,
        data,
      });
    } catch (err) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      setError(getErrorMessage(err));
      setProfileEntry(null);
    } finally {
      if (requestId === requestIdRef.current) {
        setIsProfileLoading(false);
      }
    }
  }, [accessToken]);

  useEffect(() => {
    void loadProfile();

    return () => {
      requestIdRef.current += 1;
    };
  }, [loadProfile]);

  useEffect(() => {
    setIsEditing(false);
    setIsChangingPassword(false);
    setSaveError(null);
    setVisibilityError(null);
    setNotice(null);
  }, [accessToken]);

  function handleRefresh() {
    if (
      isSavingVisibility ||
      isSaving ||
      isSigningOut
    ) {
      return;
    }

    setNotice(null);
    void loadProfile();
  }

  function openEditForm() {
    if (
      !profile ||
      isProfileLoading ||
      isSavingVisibility
    ) {
      return;
    }

    setDraftUsername(profile.username);
    setDraftEmail(profile.email);
    setSaveError(null);
    setNotice(null);
    setIsEditing(true);
  }

  function closeEditForm() {
    if (isSaving) {
      return;
    }

    setIsEditing(false);
    setSaveError(null);
  }

  function openPasswordForm() {
    if (
      !profile ||
      isProfileLoading ||
      isSavingVisibility
    ) {
      return;
    }

    setNotice(null);
    setIsChangingPassword(true);
  }

  function closePasswordForm() {
    setIsChangingPassword(false);
  }

  async function handlePasswordChanged() {
    setIsChangingPassword(false);
    setIsEditing(false);
    setProfileEntry(null);
    setNotice(null);

    requestIdRef.current += 1;

    try {
      await signOut();
    } catch {
      Alert.alert(
        'Hasło zostało zmienione',
        'Nie udało się dokończyć wylogowania. Spróbuj wylogować się ponownie.'
      );
    }
  }

  async function handleSaveProfile() {
    if (isSaving || !profile || !accessToken) {
      return;
    }

    setSaveError(null);

    if (!cleanUsername) {
      setSaveError('Nazwa użytkownika jest wymagana.');
      return;
    }

    if (cleanUsername.length > 50) {
      setSaveError(
        'Nazwa użytkownika może mieć maksymalnie 50 znaków.'
      );
      return;
    }

    if (!cleanEmail) {
      setSaveError('Adres e-mail jest wymagany.');
      return;
    }

    if (
      cleanEmail.length > 255 ||
      !EMAIL_PATTERN.test(cleanEmail)
    ) {
      setSaveError('Podaj poprawny adres e-mail.');
      return;
    }

    const payload: UpdateProfilePayload = {};

    if (cleanUsername !== profile.username) {
      payload.username = cleanUsername;
    }

    if (cleanEmail !== profile.email) {
      payload.email = cleanEmail;
    }

    if (Object.keys(payload).length === 0) {
      setIsEditing(false);
      return;
    }

    setIsSaving(true);

    try {
      const updatedProfile = await updateMyProfile(
        accessToken,
        payload
      );

      requestIdRef.current += 1;

      setProfileEntry({
        token: accessToken,
        data: updatedProfile,
      });

      setError(null);
      setIsProfileLoading(false);
      setIsEditing(false);

      setNotice(
        'Dane profilu zostały zapisane pomyślnie.'
      );
    } catch (err) {
      setSaveError(getErrorMessage(err));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleChangeVisibility(
    nextValue: boolean
  ) {
    if (
      !accessToken ||
      !profile ||
      visibilitySavingRef.current ||
      isProfileLoading ||
      isSigningOut ||
      nextValue === profile.isPublic
    ) {
      return;
    }

    visibilitySavingRef.current = true;
    setIsSavingVisibility(true);
    setVisibilityError(null);
    setNotice(null);

    try {
      const updatedProfile = await updateMyProfile(
        accessToken,
        {
          isPublic: nextValue,
        }
      );

      if (updatedProfile.isPublic !== nextValue) {
        throw new Error(
          'Serwer nie potwierdził zmiany widoczności profilu.'
        );
      }

      requestIdRef.current += 1;

      setProfileEntry({
        token: accessToken,
        data: updatedProfile,
      });

      setError(null);
      setIsProfileLoading(false);

      setNotice(
        updatedProfile.isPublic
          ? 'Profil został ustawiony jako publiczny.'
          : 'Profil został ustawiony jako prywatny.'
      );
    } catch (err) {
      setVisibilityError(
        `Nie udało się zmienić widoczności profilu. ${getErrorMessage(err)}`
      );
    } finally {
      visibilitySavingRef.current = false;
      setIsSavingVisibility(false);
    }
  }

  async function handleLogout() {
    if (
      isSigningOut ||
      isSavingVisibility ||
      isSaving
    ) {
      return;
    }

    setIsSigningOut(true);

    try {
      requestIdRef.current += 1;

      await signOut();

      setProfileEntry(null);
      setIsEditing(false);
      setIsChangingPassword(false);
      setError(null);
      setVisibilityError(null);
      setNotice(null);
    } catch {
      Alert.alert(
        'Błąd wylogowania',
        'Nie udało się usunąć zapisanej sesji.'
      );
    } finally {
      setIsSigningOut(false);
    }
  }

  if (isAuthLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <ActivityIndicator
            size="large"
            color="#2563EB"
          />

          <Text style={styles.message}>
            Przywracanie sesji użytkownika...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!accessToken) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Text style={styles.emptyTitle}>
            Brak aktywnej sesji
          </Text>

          <Text style={styles.message}>
            Zaloguj się, aby zobaczyć swój profil.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top', 'left', 'right']}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isProfileLoading}
            onRefresh={handleRefresh}
            colors={['#2563EB']}
            tintColor="#2563EB"
            enabled={!isSavingVisibility}
          />
        }
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>
              Mój profil
            </Text>

            <Text style={styles.subtitle}>
              Dane konta TravelOnTheGravel
            </Text>
          </View>

          <Pressable
            style={[
              styles.refreshButton,
              (isProfileLoading ||
                isSavingVisibility) &&
                styles.disabledButton,
            ]}
            disabled={
              isProfileLoading || isSavingVisibility
            }
            onPress={handleRefresh}
            accessibilityRole="button"
            accessibilityLabel="Odśwież profil"
          >
            <Text style={styles.refreshButtonText}>
              Odśwież
            </Text>
          </Pressable>
        </View>

        {notice && (
          <View style={styles.successBox}>
            <Text style={styles.successText}>
              {notice}
            </Text>
          </View>
        )}

        {isProfileLoading ? (
          <View style={styles.center}>
            <ActivityIndicator
              size="large"
              color="#2563EB"
            />

            <Text style={styles.message}>
              Pobieranie danych profilu...
            </Text>
          </View>
        ) : error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorTitle}>
              Nie udało się pobrać profilu
            </Text>

            <Text style={styles.errorText}>
              {error}
            </Text>

            <Pressable
              style={styles.retryButton}
              onPress={handleRefresh}
              accessibilityRole="button"
            >
              <Text style={styles.retryButtonText}>
                Spróbuj ponownie
              </Text>
            </Pressable>
          </View>
        ) : profile ? (
          <>
            <View style={styles.profileHeader}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {profile.username
                    .slice(0, 1)
                    .toUpperCase() || 'U'}
                </Text>
              </View>

              <Text style={styles.username}>
                {profile.username}
              </Text>

              <Text style={styles.profileEmail}>
                {profile.email}
              </Text>

              <View
                style={[
                  styles.visibilityBadge,
                  profile.isPublic
                    ? styles.publicBadge
                    : styles.privateBadge,
                ]}
              >
                <Text
                  style={[
                    styles.visibilityText,
                    profile.isPublic
                      ? styles.publicText
                      : styles.privateText,
                  ]}
                >
                  {profile.isPublic
                    ? 'Profil publiczny'
                    : 'Profil prywatny'}
                </Text>
              </View>
            </View>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                Dane użytkownika
              </Text>

              <Pressable
                style={styles.editButton}
                onPress={openEditForm}
                disabled={isSavingVisibility}
                accessibilityRole="button"
                accessibilityLabel="Edytuj dane profilu"
              >
                <Text style={styles.editButtonText}>
                  Edytuj dane
                </Text>
              </Pressable>
            </View>

            <View style={styles.card}>
              <Text style={styles.label}>
                Nazwa użytkownika
              </Text>

              <Text style={styles.value}>
                {profile.username}
              </Text>

              <View style={styles.divider} />

              <Text style={styles.label}>
                Adres e-mail
              </Text>

              <Text style={styles.value}>
                {profile.email}
              </Text>

              <View style={styles.divider} />

              <Text style={styles.label}>
                Identyfikator konta
              </Text>

              <Text style={styles.value}>
                {profile.id}
              </Text>

              <View style={styles.divider} />

              <Text style={styles.label}>
                Widoczność profilu
              </Text>

              <Text style={styles.value}>
                {profile.isPublic
                  ? 'Publiczny'
                  : 'Prywatny'}
              </Text>
            </View>

            <Text style={styles.hint}>
              Informacje są pobierane bezpośrednio
              z API zalogowanego użytkownika.
            </Text>

            <Text style={styles.sectionTitle}>
              Prywatność konta
            </Text>

            <View style={styles.privacyCard}>
              <View style={styles.privacyRow}>
                <View style={styles.privacyText}>
                  <Text style={styles.privacyTitle}>
                    Profil publiczny
                  </Text>

                  <Text style={styles.privacyDescription}>
                    {profile.isPublic
                      ? 'Twój profil jest widoczny dla innych użytkowników.'
                      : 'Twój profil jest ustawiony jako prywatny.'}
                  </Text>
                </View>

                <Switch
                  value={profile.isPublic}
                  onValueChange={(value) =>
                    void handleChangeVisibility(value)
                  }
                  disabled={isSavingVisibility}
                  trackColor={{
                    false: '#CBD5E1',
                    true: '#93C5FD',
                  }}
                  thumbColor={
                    profile.isPublic
                      ? '#2563EB'
                      : '#F8FAFC'
                  }
                  ios_backgroundColor="#CBD5E1"
                  accessibilityLabel="Profil publiczny"
                />
              </View>

              {isSavingVisibility && (
                <View style={styles.savingRow}>
                  <ActivityIndicator
                    size="small"
                    color="#2563EB"
                  />

                  <Text style={styles.savingText}>
                    Zapisywanie widoczności profilu...
                  </Text>
                </View>
              )}

              {visibilityError && (
                <View style={styles.visibilityErrorBox}>
                  <Text style={styles.errorText}>
                    {visibilityError}
                  </Text>
                </View>
              )}

              <Text style={styles.privacyHint}>
                Ustawienie jest zapisywane na serwerze.
                Po ponownym otwarciu lub odświeżeniu
                profilu zobaczysz aktualny stan.
              </Text>
            </View>

            <Text style={styles.sectionTitle}>
              Bezpieczeństwo konta
            </Text>

            <View style={styles.securityCard}>
              <View style={styles.securityText}>
                <Text style={styles.securityTitle}>
                  Hasło do konta
                </Text>

                <Text style={styles.securityDescription}>
                  Zmień hasło, podając obecne hasło
                  oraz nowe hasło.
                </Text>
              </View>

              <Pressable
                style={styles.passwordButton}
                onPress={openPasswordForm}
                disabled={isSavingVisibility}
                accessibilityRole="button"
                accessibilityLabel="Zmień hasło do konta"
              >
                <Text style={styles.passwordButtonText}>
                  Zmień hasło
                </Text>
              </Pressable>
            </View>
          </>
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>
              Brak danych profilu
            </Text>

            <Text style={styles.message}>
              Spróbuj ponownie pobrać dane użytkownika.
            </Text>

            <Pressable
              style={styles.retryButton}
              onPress={handleRefresh}
              accessibilityRole="button"
            >
              <Text style={styles.retryButtonText}>
                Odśwież profil
              </Text>
            </Pressable>
          </View>
        )}

        <Pressable
          style={[
            styles.logoutButton,
            (isSigningOut || isSavingVisibility) &&
              styles.disabledButton,
          ]}
          disabled={
            isSigningOut || isSavingVisibility
          }
          onPress={() => void handleLogout()}
          accessibilityRole="button"
          accessibilityLabel="Wyloguj się"
        >
          {isSigningOut ? (
            <ActivityIndicator color="#B91C1C" />
          ) : (
            <Text style={styles.logoutText}>
              Wyloguj się
            </Text>
          )}
        </Pressable>
      </ScrollView>

      <Modal
        visible={isEditing}
        animationType="slide"
        onRequestClose={closeEditForm}
      >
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
              contentContainerStyle={styles.formContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Pressable
                onPress={closeEditForm}
                disabled={isSaving}
                accessibilityRole="button"
              >
                <Text style={styles.backButton}>
                  ← Wróć do profilu
                </Text>
              </Pressable>

              <Text style={styles.formTitle}>
                Edycja danych profilu
              </Text>

              <Text style={styles.formSubtitle}>
                Zmień nazwę użytkownika lub adres e-mail.
              </Text>

              <Text style={styles.formLabel}>
                Nazwa użytkownika
              </Text>

              <TextInput
                style={styles.input}
                value={draftUsername}
                onChangeText={(value) => {
                  setDraftUsername(value);
                  setSaveError(null);
                }}
                placeholder="Nazwa użytkownika"
                placeholderTextColor="#94A3B8"
                maxLength={50}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!isSaving}
                accessibilityLabel="Nazwa użytkownika"
              />

              <Text style={styles.fieldHint}>
                Maksymalnie 50 znaków.
              </Text>

              <Text style={styles.formLabel}>
                Adres e-mail
              </Text>

              <TextInput
                style={styles.input}
                value={draftEmail}
                onChangeText={(value) => {
                  setDraftEmail(value);
                  setSaveError(null);
                }}
                placeholder="Adres e-mail"
                placeholderTextColor="#94A3B8"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                maxLength={255}
                editable={!isSaving}
                accessibilityLabel="Adres e-mail"
              />

              <Text style={styles.fieldHint}>
                Podaj prawidłowy adres e-mail.
              </Text>

              {saveError && (
                <View style={styles.errorCard}>
                  <Text style={styles.errorText}>
                    {saveError}
                  </Text>
                </View>
              )}

              <Pressable
                style={[
                  styles.saveButton,
                  (!hasChanges || isSaving) &&
                    styles.disabledButton,
                ]}
                disabled={!hasChanges || isSaving}
                onPress={() => void handleSaveProfile()}
                accessibilityRole="button"
                accessibilityLabel="Zapisz zmiany profilu"
              >
                {isSaving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveButtonText}>
                    Zapisz zmiany
                  </Text>
                )}
              </Pressable>

              <Pressable
                style={styles.cancelButton}
                onPress={closeEditForm}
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
      </Modal>

      <Modal
        visible={isChangingPassword}
        animationType="slide"
        onRequestClose={closePasswordForm}
      >
        <ChangePasswordForm
          accessToken={accessToken}
          onCancel={closePasswordForm}
          onSuccess={() => void handlePasswordChanged()}
        />
      </Modal>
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
    paddingBottom: 55,
    flexGrow: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 25,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0F172A',
  },
  subtitle: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 6,
  },
  refreshButton: {
    backgroundColor: '#EFF6FF',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  refreshButtonText: {
    color: '#1D4ED8',
    fontSize: 13,
    fontWeight: '700',
  },
  profileHeader: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 25,
    marginBottom: 26,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },
  avatarText: {
    color: '#1D4ED8',
    fontSize: 32,
    fontWeight: '700',
  },
  username: {
    fontSize: 21,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
  },
  profileEmail: {
    color: '#64748B',
    fontSize: 14,
    marginTop: 7,
    textAlign: 'center',
  },
  visibilityBadge: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    marginTop: 16,
  },
  publicBadge: {
    backgroundColor: '#ECFDF5',
  },
  privateBadge: {
    backgroundColor: '#F1F5F9',
  },
  visibilityText: {
    fontSize: 12,
    fontWeight: '700',
  },
  publicText: {
    color: '#047857',
  },
  privateText: {
    color: '#475569',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    flexShrink: 1,
    marginBottom: 12,
  },
  editButton: {
    backgroundColor: '#EFF6FF',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  editButtonText: {
    color: '#1D4ED8',
    fontSize: 13,
    fontWeight: '700',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 20,
    marginBottom: 14,
  },
  label: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 6,
  },
  value: {
    fontSize: 16,
    color: '#0F172A',
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 16,
  },
  hint: {
    color: '#64748B',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 28,
  },
  privacyCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 20,
    marginBottom: 26,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  privacyText: {
    flex: 1,
  },
  privacyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  privacyDescription: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 20,
    marginTop: 7,
  },
  privacyHint: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 19,
    marginTop: 15,
  },
  savingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 17,
  },
  savingText: {
    flex: 1,
    color: '#2563EB',
    fontSize: 13,
    fontWeight: '600',
  },
  visibilityErrorBox: {
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    padding: 12,
    marginTop: 16,
  },
  securityCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 20,
    marginBottom: 22,
  },
  securityText: {
    marginBottom: 17,
  },
  securityTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  securityDescription: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 20,
    marginTop: 7,
  },
  passwordButton: {
    backgroundColor: '#EFF6FF',
    borderRadius: 11,
    paddingVertical: 14,
    alignItems: 'center',
  },
  passwordButtonText: {
    color: '#1D4ED8',
    fontSize: 14,
    fontWeight: '700',
  },
  logoutButton: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2',
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 53,
    marginTop: 12,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#B91C1C',
  },
  center: {
    flex: 1,
    minHeight: 190,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  message: {
    color: '#64748B',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 14,
    lineHeight: 22,
  },
  errorCard: {
    backgroundColor: '#FEF2F2',
    borderRadius: 14,
    padding: 20,
    marginBottom: 20,
  },
  errorTitle: {
    color: '#B91C1C',
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 10,
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 14,
    lineHeight: 22,
  },
  retryButton: {
    backgroundColor: '#2563EB',
    borderRadius: 10,
    paddingVertical: 13,
    paddingHorizontal: 20,
    alignItems: 'center',
    marginTop: 18,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 22,
    marginBottom: 20,
  },
  emptyTitle: {
    color: '#0F172A',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  disabledButton: {
    opacity: 0.5,
  },
  successBox: {
    backgroundColor: '#ECFDF5',
    borderRadius: 12,
    padding: 14,
    marginBottom: 20,
  },
  successText: {
    color: '#047857',
    fontSize: 14,
    fontWeight: '600',
  },
  formContent: {
    padding: 20,
    paddingBottom: 48,
    flexGrow: 1,
  },
  backButton: {
    color: '#2563EB',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 24,
  },
  formTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: '#0F172A',
  },
  formSubtitle: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 21,
    marginTop: 10,
    marginBottom: 28,
  },
  formLabel: {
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
  },
  fieldHint: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 8,
    marginBottom: 24,
  },
  saveButton: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  cancelButton: {
    padding: 16,
    alignItems: 'center',
    marginTop: 12,
  },
  cancelButtonText: {
    color: '#475569',
    fontWeight: '600',
    fontSize: 15,
  },
});
