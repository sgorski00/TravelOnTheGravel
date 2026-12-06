
import {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiHttpError } from '@/features/auth/auth-api';

import {
  fetchPublicProfile,
  searchPublicProfiles,
  type PublicProfile,
  type PublicUser,
} from '../public-profiles-api';

type Props = {
  visible: boolean;
  accessToken: string;
  onClose: () => void;
};

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiHttpError) {
    switch (error.status) {
      case 400:
        return 'Wpisz co najmniej 2 znaki.';
      case 401:
        return 'Sesja wygasła. Zaloguj się ponownie.';
      case 403:
        return 'Ten profil jest prywatny lub nie masz do niego dostępu.';
      case 404:
        return 'Nie znaleziono wybranego profilu.';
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

function formatDate(value: string | null | undefined): string {
  if (!value) {
    return 'Nie podano';
  }

  const parts = value.slice(0, 10).split('-');

  if (parts.length !== 3) {
    return value;
  }

  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

export default function ProfilesSearchModal({
  visible,
  accessToken,
  onClose,
}: Props) {
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<PublicUser[]>([]);

  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const [searchError, setSearchError] =
    useState<string | null>(null);

  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [searchRetry, setSearchRetry] = useState(0);

  const [selectedId, setSelectedId] =
    useState<number | null>(null);

  const [selectedProfile, setSelectedProfile] =
    useState<PublicProfile | null>(null);

  const [isLoadingProfile, setIsLoadingProfile] =
    useState(false);

  const [profileError, setProfileError] =
    useState<string | null>(null);

  const [profileRetry, setProfileRetry] = useState(0);

  const searchRequestRef = useRef(0);
  const profileRequestRef = useRef(0);

  const cleanQuery = query.trim();

  useEffect(() => {
    if (visible) {
      return;
    }

    setQuery('');
    setUsers([]);
    setSearchError(null);
    setSelectedId(null);
    setSelectedProfile(null);
    setProfileError(null);
    setCurrentPage(0);
    setTotalPages(0);
    setTotalElements(0);
    setIsSearching(false);
    setIsLoadingMore(false);
  }, [visible]);

  useEffect(() => {
    if (!visible || selectedId !== null) {
      return;
    }

    const requestId = ++searchRequestRef.current;

    setUsers([]);
    setCurrentPage(0);
    setTotalPages(0);
    setTotalElements(0);
    setSearchError(null);
    setIsLoadingMore(false);

    if (cleanQuery.length < 2) {
      setIsSearching(false);
      return;
    }

    setIsSearching(true);

    const timer = setTimeout(() => {
      void searchPublicProfiles(
        accessToken,
        cleanQuery,
        0
      )
        .then((response) => {
          if (requestId !== searchRequestRef.current) {
            return;
          }

          setUsers(response.content);
          setCurrentPage(response.page.number);
          setTotalPages(response.page.totalPages);
          setTotalElements(response.page.totalElements);
        })
        .catch((error: unknown) => {
          if (requestId !== searchRequestRef.current) {
            return;
          }

          setSearchError(getErrorMessage(error));
        })
        .finally(() => {
          if (requestId === searchRequestRef.current) {
            setIsSearching(false);
          }
        });
    }, 450);

    return () => {
      clearTimeout(timer);
      searchRequestRef.current += 1;
    };
  }, [
    accessToken,
    cleanQuery,
    searchRetry,
    selectedId,
    visible,
  ]);

  useEffect(() => {
    if (!visible || selectedId === null) {
      return;
    }

    const requestId = ++profileRequestRef.current;

    setIsLoadingProfile(true);
    setSelectedProfile(null);
    setProfileError(null);

    void fetchPublicProfile(accessToken, selectedId)
      .then((profile) => {
        if (requestId !== profileRequestRef.current) {
          return;
        }

        setSelectedProfile(profile);
      })
      .catch((error: unknown) => {
        if (requestId !== profileRequestRef.current) {
          return;
        }

        setProfileError(getErrorMessage(error));
      })
      .finally(() => {
        if (requestId === profileRequestRef.current) {
          setIsLoadingProfile(false);
        }
      });

    return () => {
      profileRequestRef.current += 1;
    };
  }, [
    accessToken,
    profileRetry,
    selectedId,
    visible,
  ]);

  async function loadMore() {
    if (
      isSearching ||
      isLoadingMore ||
      searchError ||
      cleanQuery.length < 2 ||
      currentPage + 1 >= totalPages
    ) {
      return;
    }

    const requestId = searchRequestRef.current;
    const nextPage = currentPage + 1;

    setIsLoadingMore(true);

    try {
      const response = await searchPublicProfiles(
        accessToken,
        cleanQuery,
        nextPage
      );

      if (requestId !== searchRequestRef.current) {
        return;
      }

      setUsers((current) => {
        const ids = new Set(
          current.map((user) => user.id)
        );

        return [
          ...current,
          ...response.content.filter(
            (user) => !ids.has(user.id)
          ),
        ];
      });

      setCurrentPage(response.page.number);
      setTotalPages(response.page.totalPages);
      setTotalElements(response.page.totalElements);
    } catch (error) {
      if (requestId === searchRequestRef.current) {
        setSearchError(getErrorMessage(error));
      }
    } finally {
      if (requestId === searchRequestRef.current) {
        setIsLoadingMore(false);
      }
    }
  }

  function handleChangeQuery(value: string) {
    setQuery(value);
    setSelectedId(null);
    setSearchError(null);
  }

  function goBackToResults() {
    setSelectedId(null);
    setSelectedProfile(null);
    setProfileError(null);
  }

  function renderUser({ item }: { item: PublicUser }) {
    return (
      <Pressable
        style={styles.userCard}
        onPress={() => setSelectedId(item.id)}
        accessibilityRole="button"
        accessibilityLabel={`Otwórz profil ${item.username}`}
      >
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {item.username.slice(0, 1).toUpperCase()}
          </Text>
        </View>

        <View style={styles.userInfo}>
          <Text style={styles.userName}>
            {item.username}
          </Text>

          <Text style={styles.publicLabel}>
            Profil publiczny
          </Text>
        </View>

        <Text style={styles.arrow}>
          ›
        </Text>
      </Pressable>
    );
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={
        selectedId === null
          ? onClose
          : goBackToResults
      }
    >
      <SafeAreaView
        style={styles.container}
        edges={['top', 'bottom', 'left', 'right']}
      >
        {selectedId === null ? (
          <View style={styles.flex}>
            <View style={styles.header}>
              <Pressable
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Zamknij wyszukiwanie"
              >
                <Text style={styles.backButton}>
                  ← Mój profil
                </Text>
              </Pressable>

              <Text style={styles.title}>
                Znajdź użytkowników
              </Text>

              <Text style={styles.subtitle}>
                Wyszukuj publiczne profile po nazwie
                użytkownika.
              </Text>

              <TextInput
                style={styles.input}
                value={query}
                onChangeText={handleChangeQuery}
                placeholder="Wpisz nazwę użytkownika..."
                placeholderTextColor="#94A3B8"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="off"
                returnKeyType="search"
                accessibilityLabel="Wyszukaj profile"
              />

              {cleanQuery.length >= 2 &&
                !isSearching &&
                !searchError && (
                  <Text style={styles.resultCount}>
                    Znaleziono profili: {totalElements}
                  </Text>
                )}
            </View>

            {cleanQuery.length < 2 ? (
              <View style={styles.center}>
                <Text style={styles.emptyTitle}>
                  Wyszukaj publiczny profil
                </Text>

                <Text style={styles.emptyText}>
                  Wpisz przynajmniej 2 znaki nazwy
                  użytkownika.
                </Text>
              </View>
            ) : isSearching ? (
              <View style={styles.center}>
                <ActivityIndicator
                  size="large"
                  color="#2563EB"
                />

                <Text style={styles.emptyText}>
                  Wyszukiwanie profili...
                </Text>
              </View>
            ) : searchError && users.length === 0 ? (
              <View style={styles.center}>
                <Text style={styles.errorTitle}>
                  Błąd wyszukiwania
                </Text>

                <Text style={styles.errorText}>
                  {searchError}
                </Text>

                <Pressable
                  style={styles.primaryButton}
                  onPress={() =>
                    setSearchRetry((value) => value + 1)
                  }
                  accessibilityRole="button"
                >
                  <Text style={styles.primaryButtonText}>
                    Spróbuj ponownie
                  </Text>
                </Pressable>
              </View>
            ) : (
              <FlatList
                data={users}
                keyExtractor={(item) => String(item.id)}
                renderItem={renderUser}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                initialNumToRender={12}
                maxToRenderPerBatch={12}
                windowSize={7}
                ListEmptyComponent={
                  <View style={styles.center}>
                    <Text style={styles.emptyTitle}>
                      Brak wyników
                    </Text>

                    <Text style={styles.emptyText}>
                      Nie znaleziono publicznych profili
                      pasujących do podanej nazwy.
                    </Text>
                  </View>
                }
                ListFooterComponent={
                  <View style={styles.listFooter}>
                    {searchError && (
                      <View style={styles.errorBox}>
                        <Text style={styles.errorText}>
                          {searchError}
                        </Text>
                      </View>
                    )}

                    {isLoadingMore && (
                      <ActivityIndicator
                        size="small"
                        color="#2563EB"
                      />
                    )}

                    {!isLoadingMore &&
                      currentPage + 1 < totalPages && (
                        <Pressable
                          style={styles.moreButton}
                          onPress={() => void loadMore()}
                          accessibilityRole="button"
                        >
                          <Text style={styles.moreButtonText}>
                            Pokaż więcej wyników
                          </Text>
                        </Pressable>
                      )}
                  </View>
                }
              />
            )}
          </View>
        ) : (
          <View style={styles.flex}>
            <View style={styles.header}>
              <Pressable
                onPress={goBackToResults}
                accessibilityRole="button"
                accessibilityLabel="Wróć do wyników wyszukiwania"
              >
                <Text style={styles.backButton}>
                  ← Wyniki wyszukiwania
                </Text>
              </Pressable>

              <Text style={styles.title}>
                Profil użytkownika
              </Text>
            </View>

            {isLoadingProfile ? (
              <View style={styles.center}>
                <ActivityIndicator
                  size="large"
                  color="#2563EB"
                />

                <Text style={styles.emptyText}>
                  Pobieranie profilu...
                </Text>
              </View>
            ) : profileError ? (
              <View style={styles.center}>
                <Text style={styles.errorTitle}>
                  Nie udało się otworzyć profilu
                </Text>

                <Text style={styles.errorText}>
                  {profileError}
                </Text>

                <Pressable
                  style={styles.primaryButton}
                  onPress={() =>
                    setProfileRetry((value) => value + 1)
                  }
                  accessibilityRole="button"
                >
                  <Text style={styles.primaryButtonText}>
                    Spróbuj ponownie
                  </Text>
                </Pressable>
              </View>
            ) : selectedProfile ? (
              <ScrollView
                contentContainerStyle={styles.profileContent}
                showsVerticalScrollIndicator={false}
              >
                <View style={styles.profileCard}>
                  <View style={styles.largeAvatar}>
                    <Text style={styles.largeAvatarText}>
                      {selectedProfile.username
                        .slice(0, 1)
                        .toUpperCase()}
                    </Text>
                  </View>

                  <Text style={styles.profileName}>
                    {selectedProfile.username}
                  </Text>

                  <Text style={styles.publicLabel}>
                    Profil publiczny
                  </Text>
                </View>

                <Text style={styles.sectionTitle}>
                  Podróże ({selectedProfile.trips.length})
                </Text>

                {selectedProfile.trips.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Text style={styles.emptyText}>
                      Ten użytkownik nie ma jeszcze
                      udostępnionych podróży.
                    </Text>
                  </View>
                ) : (
                  selectedProfile.trips.map((trip) => (
                    <View
                      key={trip.id}
                      style={styles.tripCard}
                    >
                      <Text style={styles.tripName}>
                        {trip.name}
                      </Text>

                      <Text style={styles.tripDate}>
                        {formatDate(trip.startDate)}
                        {' – '}
                        {trip.endDate
                          ? formatDate(trip.endDate)
                          : 'bez daty zakończenia'}
                      </Text>
                    </View>
                  ))
                )}

                <Text style={styles.hint}>
                  To publiczny podgląd profilu,
                  bez możliwości edycji danych.
                </Text>
              </ScrollView>
            ) : null}
          </View>
        )}
      </SafeAreaView>
    </Modal>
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
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
  },
  backButton: {
    color: '#2563EB',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 24,
  },
  title: {
    color: '#0F172A',
    fontSize: 27,
    fontWeight: '700',
  },
  subtitle: {
    color: '#64748B',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 9,
    marginBottom: 20,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 15,
    fontSize: 15,
    color: '#0F172A',
  },
  resultCount: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 14,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    flexGrow: 1,
  },
  userCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 15,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#1D4ED8',
    fontSize: 20,
    fontWeight: '700',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  publicLabel: {
    color: '#047857',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 6,
  },
  arrow: {
    color: '#2563EB',
    fontSize: 27,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    minHeight: 180,
  },
  emptyTitle: {
    color: '#0F172A',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyText: {
    color: '#64748B',
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 10,
  },
  errorTitle: {
    color: '#B91C1C',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: 12,
  },
  primaryButton: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 22,
    marginTop: 20,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  listFooter: {
    paddingBottom: 16,
    alignItems: 'center',
  },
  moreButton: {
    paddingHorizontal: 20,
    paddingVertical: 13,
    backgroundColor: '#EFF6FF',
    borderRadius: 10,
  },
  moreButtonText: {
    color: '#1D4ED8',
    fontSize: 14,
    fontWeight: '700',
  },
  errorBox: {
    padding: 12,
    backgroundColor: '#FEF2F2',
    borderRadius: 10,
    marginBottom: 14,
    width: '100%',
  },
  profileContent: {
    padding: 20,
    paddingBottom: 45,
  },
  profileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 26,
    alignItems: 'center',
    marginBottom: 26,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  largeAvatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  largeAvatarText: {
    color: '#1D4ED8',
    fontSize: 31,
    fontWeight: '700',
  },
  profileName: {
    color: '#0F172A',
    fontSize: 22,
    fontWeight: '700',
  },
  sectionTitle: {
    color: '#0F172A',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 14,
  },
  tripCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 18,
    marginBottom: 12,
  },
  tripName: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '700',
  },
  tripDate: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 9,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 20,
  },
  hint: {
    color: '#64748B',
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 15,
  },
});
