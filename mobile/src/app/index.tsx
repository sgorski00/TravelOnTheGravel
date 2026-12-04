
import { useCallback, useEffect, useState } from 'react';

import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import TripCard from '@/features/trips/components/TripCard';
import TripDetails from '@/features/trips/components/TripDetails';
import type { Trip } from '@/features/trips/mock-trips';
import { fetchTripsMock } from '@/features/trips/trips-service';
import { fetchTripsFromApi } from '@/features/trips/trips-api';

export default function TripsScreen() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Wybrana podróż, której szczegóły wyświetlamy.
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(
    null
  );

  // Tymczasowy mechanizm testowy.
  // Docelowo token będzie pochodził z sesji użytkownika.
  const [draftToken, setDraftToken] = useState('');
  const [activeToken, setActiveToken] = useState<string | null>(
    null
  );

  const loadTrips = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const data = activeToken
        ? await fetchTripsFromApi(activeToken)
        : await fetchTripsMock();

      setTrips(data);
    } catch (err) {
      setTrips([]);

      setError(
        err instanceof Error
          ? err.message
          : 'Nie udało się pobrać podróży.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [activeToken]);

  useEffect(() => {
    void loadTrips();
  }, [loadTrips]);

  function connectToApi() {
    const token = draftToken.trim();

    if (!token) {
      return;
    }

    setActiveToken(token);
    setDraftToken('');
  }

  function returnToDemo() {
    setActiveToken(null);
    setDraftToken('');
  }

  function openTripDetails(trip: Trip) {
    setSelectedTrip(trip);
  }

  function closeTripDetails() {
    setSelectedTrip(null);
  }

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top', 'left', 'right']}
    >
      <View style={styles.header}>
        <Text style={styles.title}>
          Moje podróże
        </Text>

        <Text style={styles.subtitle}>
          Twoja historia podróżowania
        </Text>

        <Text style={styles.modeLabel}>
          {activeToken
            ? 'Źródło danych: API Spring Boot'
            : 'Źródło danych: demonstracyjne'}
        </Text>
      </View>

      {__DEV__ && (
        <View style={styles.testPanel}>
          <Text style={styles.testTitle}>
            Test połączenia z API
          </Text>

          <TextInput
            style={styles.tokenInput}
            value={draftToken}
            onChangeText={setDraftToken}
            placeholder="Wklej testowy accessToken"
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry
          />

          <View style={styles.buttonRow}>
            <Pressable
              style={styles.primaryButton}
              onPress={connectToApi}
              disabled={!draftToken.trim()}
            >
              <Text style={styles.primaryButtonText}>
                Pobierz z API
              </Text>
            </Pressable>

            <Pressable
              style={styles.secondaryButton}
              onPress={returnToDemo}
            >
              <Text style={styles.secondaryButtonText}>
                Demo
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator
            size="large"
            color="#2563EB"
          />

          <Text style={styles.message}>
            Ładowanie podróży...
          </Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorTitle}>
            Wystąpił błąd
          </Text>

          <Text style={styles.message}>
            {error}
          </Text>

          <Pressable
            style={styles.retryButton}
            onPress={() => void loadTrips()}
          >
            <Text style={styles.primaryButtonText}>
              Spróbuj ponownie
            </Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={trips}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TripCard
              trip={item}
              onPress={() => openTripDetails(item)}
            />
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyTitle}>
                Nie masz jeszcze podróży
              </Text>

              <Text style={styles.message}>
                Dodaj swoją pierwszą podróż, aby
                rozpocząć tworzenie dziennika.
              </Text>
            </View>
          }
        />
      )}

      <Modal
        visible={selectedTrip !== null}
        animationType="slide"
        onRequestClose={closeTripDetails}
      >
        {selectedTrip ? (
          <TripDetails
            trip={selectedTrip}
            onBack={closeTripDetails}
          />
        ) : null}
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 14,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0F172A',
  },
  subtitle: {
    fontSize: 15,
    color: '#64748B',
    marginTop: 6,
  },
  modeLabel: {
    fontSize: 12,
    color: '#2563EB',
    marginTop: 10,
  },
  testPanel: {
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 14,
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
  },
  testTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E40AF',
    marginBottom: 10,
  },
  tokenInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: '#0F172A',
  },
  buttonRow: {
    flexDirection: 'row',
    marginTop: 10,
    gap: 10,
  },
  primaryButton: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 8,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
  },
  secondaryButtonText: {
    color: '#1D4ED8',
    fontSize: 13,
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    flexGrow: 1,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  message: {
    fontSize: 15,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 22,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#DC2626',
  },
  retryButton: {
    marginTop: 24,
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 24,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: '600',
    color: '#0F172A',
  },
});
