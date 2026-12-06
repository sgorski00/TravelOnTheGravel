
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import {
  ApiHttpError,
  getMyProfile,
} from '@/features/auth/auth-api';

import { useAuth } from '@/features/auth/auth-context';

type Profile = Awaited<ReturnType<typeof getMyProfile>>;

type ProfileEntry = {
  token: string;
  data: Profile;
};

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiHttpError) {
    switch (error.status) {
      case 401:
        return 'Sesja wygasła. Zaloguj się ponownie.';
      case 403:
        return 'Nie masz uprawnień do wyświetlenia profilu.';
      case 404:
        return 'Nie znaleziono profilu użytkownika.';
      default:
        return `Błąd serwera (${error.status}).`;
    }
  }

  if (error instanceof TypeError) {
    return 'Nie można połączyć się z serwerem.';
  }

  return error instanceof Error
    ? error.message
    : 'Nie udało się pobrać profilu.';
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

  const [error, setError] =
    useState<string | null>(null);

  const requestIdRef = useRef(0);

  const profile =
    accessToken && profileEntry?.token === accessToken
      ? profileEntry.data
      : null;

  const loadProfile = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    setIsProfileLoading(true);
    setError(null);
    setProfileEntry(null);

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

      setProfileEntry(null);
      setError(getErrorMessage(err));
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

  async function handleLogout() {
    if (isSigningOut) {
      return;
    }

    setIsSigningOut(true);

    try {
      await signOut();

      setProfileEntry(null);
      setError(null);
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
            onRefresh={() => void loadProfile()}
            colors={['#2563EB']}
            tintColor="#2563EB"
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
              isProfileLoading && styles.disabledButton,
            ]}
            disabled={isProfileLoading}
            onPress={() => void loadProfile()}
            accessibilityRole="button"
            accessibilityLabel="Odśwież profil"
          >
            <Text style={styles.refreshButtonText}>
              Odśwież
            </Text>
          </Pressable>
        </View>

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
              onPress={() => void loadProfile()}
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
                    ?.slice(0, 1)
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

            <Text style={styles.sectionTitle}>
              Dane użytkownika
            </Text>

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
              onPress={() => void loadProfile()}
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
            isSigningOut && styles.disabledButton,
          ]}
          disabled={isSigningOut}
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 12,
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
});
