
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiHttpError } from '@/features/auth/auth-api';
import { useAuth } from '@/features/auth/auth-context';

import {
  fetchStatistics,
  fetchStatisticsYears,
  type StatisticsData,
} from '@/features/statistics/statistics-api';

const TRANSPORT_TYPES = [
  { key: 'CAR', label: 'Samochód' },
  { key: 'PLANE', label: 'Samolot' },
  { key: 'TRAIN', label: 'Pociąg' },
  { key: 'OTHER', label: 'Inny transport' },
] as const;

function formatKm(meters: number): string {
  return `${(meters / 1000).toFixed(1).replace('.', ',')} km`;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiHttpError) {
    switch (error.status) {
      case 401:
        return 'Sesja wygasła. Zaloguj się ponownie.';
      case 403:
        return 'Nie masz uprawnień do tych danych.';
      default:
        return `Błąd serwera (${error.status}).`;
    }
  }

  if (error instanceof TypeError) {
    return 'Nie można połączyć się z serwerem.';
  }

  return error instanceof Error
    ? error.message
    : 'Nie udało się pobrać danych.';
}

export default function StatisticsScreen() {
  const { accessToken } = useAuth();

  const [selectedYear, setSelectedYear] =
    useState<number | null>(null);

  const [availableYears, setAvailableYears] =
    useState<number[]>([]);

  const [statistics, setStatistics] =
    useState<StatisticsData | null>(null);

  const [isLoadingYears, setIsLoadingYears] =
    useState(true);

  const [isLoadingStatistics, setIsLoadingStatistics] =
    useState(true);

  const [isRefreshing, setIsRefreshing] =
    useState(false);

  const [yearsError, setYearsError] =
    useState<string | null>(null);

  const [statisticsError, setStatisticsError] =
    useState<string | null>(null);

  const yearsRequestRef = useRef(0);
  const statisticsRequestRef = useRef(0);

  const loadYears = useCallback(async () => {
    const requestId = ++yearsRequestRef.current;

    setIsLoadingYears(true);
    setYearsError(null);

    try {
      if (!accessToken) {
        throw new Error('Brak aktywnej sesji.');
      }

      const years = await fetchStatisticsYears(
        accessToken
      );

      if (requestId !== yearsRequestRef.current) {
        return;
      }

      setAvailableYears(years);
    } catch (error) {
      if (requestId !== yearsRequestRef.current) {
        return;
      }

      setAvailableYears([]);
      setYearsError(getErrorMessage(error));
    } finally {
      if (requestId === yearsRequestRef.current) {
        setIsLoadingYears(false);
      }
    }
  }, [accessToken]);

  const loadStatistics = useCallback(
    async (year: number | null) => {
      const requestId =
        ++statisticsRequestRef.current;

      setIsLoadingStatistics(true);
      setStatisticsError(null);
      setStatistics(null);

      try {
        if (!accessToken) {
          throw new Error('Brak aktywnej sesji.');
        }

        const data = await fetchStatistics(
          accessToken,
          year
        );

        if (
          requestId !== statisticsRequestRef.current
        ) {
          return;
        }

        setStatistics(data);
      } catch (error) {
        if (
          requestId !== statisticsRequestRef.current
        ) {
          return;
        }

        setStatistics(null);
        setStatisticsError(getErrorMessage(error));
      } finally {
        if (
          requestId === statisticsRequestRef.current
        ) {
          setIsLoadingStatistics(false);
        }
      }
    },
    [accessToken]
  );

  useEffect(() => {
    void loadYears();

    return () => {
      yearsRequestRef.current += 1;
    };
  }, [loadYears]);

  useEffect(() => {
    void loadStatistics(selectedYear);

    return () => {
      statisticsRequestRef.current += 1;
    };
  }, [loadStatistics, selectedYear]);

  useEffect(() => {
    setSelectedYear(null);
  }, [accessToken]);

  async function handleRefresh() {
    setIsRefreshing(true);

    try {
      await Promise.all([
        loadYears(),
        loadStatistics(selectedYear),
      ]);
    } finally {
      setIsRefreshing(false);
    }
  }

  function handleSelectYear(year: number | null) {
    if (selectedYear === year) {
      return;
    }

    setStatistics(null);
    setStatisticsError(null);
    setIsLoadingStatistics(true);
    setSelectedYear(year);
  }

  const metrics = statistics
    ? [
        {
          key: 'trips',
          label: 'Podróże',
          value: String(statistics.tripCount),
        },
        {
          key: 'countries',
          label: 'Odwiedzone kraje',
          value: String(statistics.countryCount),
        },
        {
          key: 'places',
          label: 'Odwiedzone miejsca',
          value: String(statistics.placeCount),
        },
        {
          key: 'distance',
          label: 'Łączny dystans',
          value: formatKm(
            statistics.totalDistanceMeters
          ),
        },
      ]
    : [];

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
            refreshing={isRefreshing}
            onRefresh={() => void handleRefresh()}
            colors={['#2563EB']}
            tintColor="#2563EB"
          />
        }
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>
              Statystyki
            </Text>

            <Text style={styles.subtitle}>
              Podsumowanie Twoich podróży
            </Text>
          </View>

          <Pressable
            style={styles.refreshButton}
            onPress={() => void handleRefresh()}
            disabled={isRefreshing}
            accessibilityRole="button"
            accessibilityLabel="Odśwież statystyki"
          >
            <Text style={styles.refreshButtonText}>
              Odśwież
            </Text>
          </Pressable>
        </View>

        <Text style={styles.sectionTitle}>
          Zakres statystyk
        </Text>

        <Text style={styles.sectionDescription}>
          Wybierz całą historię lub konkretny rok.
        </Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.yearsContainer}
          keyboardShouldPersistTaps="handled"
        >
          <Pressable
            style={[
              styles.yearButton,
              selectedYear === null &&
                styles.yearButtonSelected,
            ]}
            onPress={() => handleSelectYear(null)}
            accessibilityRole="button"
            accessibilityState={{
              selected: selectedYear === null,
            }}
          >
            <Text
              style={[
                styles.yearButtonText,
                selectedYear === null &&
                  styles.yearButtonTextSelected,
              ]}
            >
              Cała historia
            </Text>
          </Pressable>

          {availableYears.map((year) => (
            <Pressable
              key={year}
              style={[
                styles.yearButton,
                selectedYear === year &&
                  styles.yearButtonSelected,
              ]}
              onPress={() => handleSelectYear(year)}
              accessibilityRole="button"
              accessibilityState={{
                selected: selectedYear === year,
              }}
            >
              <Text
                style={[
                  styles.yearButtonText,
                  selectedYear === year &&
                    styles.yearButtonTextSelected,
                ]}
              >
                {year}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {isLoadingYears && (
          <View style={styles.loadingRow}>
            <ActivityIndicator
              size="small"
              color="#2563EB"
            />

            <Text style={styles.loadingText}>
              Pobieranie dostępnych lat...
            </Text>
          </View>
        )}

        {!isLoadingYears &&
          !yearsError &&
          availableYears.length === 0 && (
            <Text style={styles.hint}>
              Brak lat z zapisanymi podróżami.
            </Text>
          )}

        {yearsError && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>
              Nie udało się pobrać listy lat.
              {' '}{yearsError}
            </Text>

            <Pressable
              style={styles.retryButton}
              onPress={() => void loadYears()}
              accessibilityRole="button"
            >
              <Text style={styles.retryButtonText}>
                Spróbuj ponownie
              </Text>
            </Pressable>
          </View>
        )}

        <View style={styles.activeScope}>
          <Text style={styles.activeScopeLabel}>
            Aktualny zakres
          </Text>

          <Text style={styles.activeScopeValue}>
            {selectedYear === null
              ? 'Wszystkie lata'
              : `Rok ${selectedYear}`}
          </Text>
        </View>

        {isLoadingStatistics ? (
          <View style={styles.center}>
            <ActivityIndicator
              size="large"
              color="#2563EB"
            />

            <Text style={styles.loadingMessage}>
              Pobieranie statystyk...
            </Text>
          </View>
        ) : statisticsError ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorTitle}>
              Nie udało się pobrać statystyk
            </Text>

            <Text style={styles.errorText}>
              {statisticsError}
            </Text>

            <Pressable
              style={styles.retryButton}
              onPress={() =>
                void loadStatistics(selectedYear)
              }
              accessibilityRole="button"
            >
              <Text style={styles.retryButtonText}>
                Spróbuj ponownie
              </Text>
            </Pressable>
          </View>
        ) : statistics ? (
          <>
            {statistics.tripCount === 0 && (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>
                  Brak podróży w wybranym zakresie
                </Text>

                <Text style={styles.emptyText}>
                  {selectedYear === null
                    ? 'Nie masz jeszcze zapisanych podróży.'
                    : `Nie masz podróży rozpoczynających się w ${selectedYear} roku.`}
                </Text>
              </View>
            )}

            <Text style={styles.sectionTitle}>
              Podsumowanie
            </Text>

            <View style={styles.metricsGrid}>
              {metrics.map((metric) => (
                <View
                  key={metric.key}
                  style={styles.metricCard}
                >
                  <Text style={styles.metricLabel}>
                    {metric.label}
                  </Text>

                  <Text
                    style={styles.metricValue}
                    numberOfLines={2}
                    adjustsFontSizeToFit
                  >
                    {metric.value}
                  </Text>
                </View>
              ))}
            </View>

            <Text style={styles.sectionTitle}>
              Dystans według transportu
            </Text>

            <View style={styles.card}>
              {TRANSPORT_TYPES.map(
                (transport, index) => {
                  const meters =
                    statistics.distanceByTransport[
                      transport.key
                    ] ?? 0;

                  return (
                    <View
                      key={transport.key}
                      style={[
                        styles.dataRow,
                        index > 0 && styles.rowDivider,
                      ]}
                    >
                      <Text style={styles.dataLabel}>
                        {transport.label}
                      </Text>

                      <Text style={styles.dataValue}>
                        {formatKm(meters)}
                      </Text>
                    </View>
                  );
                }
              )}
            </View>

            <Text style={styles.sectionTitle}>
              Odwiedzone kraje
            </Text>

            {statistics.countries.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>
                  Brak odwiedzonych krajów
                  w tym zakresie.
                </Text>
              </View>
            ) : (
              <View style={styles.card}>
                <Text style={styles.countriesCount}>
                  Liczba krajów: {statistics.countryCount}
                </Text>

                <View style={styles.countriesContainer}>
                  {statistics.countries.map(
                    (country) => (
                      <View
                        key={country}
                        style={styles.countryChip}
                      >
                        <Text
                          style={styles.countryText}
                        >
                          {country}
                        </Text>
                      </View>
                    )
                  )}
                </View>
              </View>
            )}

            <Text style={styles.footerHint}>
              Podróże są przypisywane do roku na
              podstawie daty rozpoczęcia.
            </Text>
          </>
        ) : (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              Brak danych do wyświetlenia.
            </Text>
          </View>
        )}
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
    paddingBottom: 48,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 28,
  },
  headerText: {
    flex: 1,
  },
  title: {
    color: '#0F172A',
    fontSize: 28,
    fontWeight: '700',
  },
  subtitle: {
    color: '#64748B',
    fontSize: 14,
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
  sectionTitle: {
    color: '#0F172A',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  sectionDescription: {
    color: '#64748B',
    fontSize: 13,
    marginBottom: 16,
  },
  yearsContainer: {
    gap: 9,
    paddingBottom: 12,
  },
  yearButton: {
    paddingHorizontal: 17,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
  },
  yearButtonSelected: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  yearButtonText: {
    color: '#475569',
    fontSize: 14,
    fontWeight: '600',
  },
  yearButtonTextSelected: {
    color: '#FFFFFF',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
    marginBottom: 16,
  },
  loadingText: {
    color: '#64748B',
    fontSize: 13,
  },
  hint: {
    color: '#64748B',
    fontSize: 13,
    marginBottom: 12,
  },
  activeScope: {
    backgroundColor: '#EFF6FF',
    borderRadius: 14,
    padding: 16,
    marginTop: 12,
    marginBottom: 26,
  },
  activeScopeLabel: {
    color: '#64748B',
    fontSize: 12,
  },
  activeScopeValue: {
    color: '#1D4ED8',
    fontSize: 18,
    fontWeight: '700',
    marginTop: 5,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 180,
  },
  loadingMessage: {
    color: '#64748B',
    fontSize: 14,
    marginTop: 16,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 28,
  },
  metricCard: {
    flexGrow: 1,
    flexBasis: '46%',
    minWidth: 130,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 17,
    minHeight: 112,
    justifyContent: 'space-between',
  },
  metricLabel: {
    color: '#64748B',
    fontSize: 13,
    lineHeight: 18,
  },
  metricValue: {
    color: '#0F172A',
    fontSize: 25,
    fontWeight: '700',
    marginTop: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 18,
    marginBottom: 28,
  },
  dataRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  dataLabel: {
    color: '#475569',
    fontSize: 14,
    flex: 1,
  },
  dataValue: {
    color: '#0F172A',
    fontSize: 14,
    fontWeight: '700',
  },
  countriesCount: {
    color: '#64748B',
    fontSize: 13,
    marginBottom: 14,
  },
  countriesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  countryChip: {
    backgroundColor: '#EFF6FF',
    borderRadius: 9,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  countryText: {
    color: '#1D4ED8',
    fontSize: 13,
    fontWeight: '700',
  },
  emptyBox: {
    backgroundColor: '#EFF6FF',
    borderRadius: 14,
    padding: 20,
    marginBottom: 26,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 20,
    marginBottom: 28,
  },
  emptyTitle: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  emptyText: {
    color: '#64748B',
    fontSize: 14,
    lineHeight: 22,
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderRadius: 14,
    padding: 18,
    marginBottom: 22,
  },
  errorTitle: {
    color: '#B91C1C',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 13,
    lineHeight: 20,
  },
  retryButton: {
    marginTop: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  retryButtonText: {
    color: '#B91C1C',
    fontSize: 13,
    fontWeight: '700',
  },
  footerHint: {
    color: '#64748B',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 4,
  },
});
