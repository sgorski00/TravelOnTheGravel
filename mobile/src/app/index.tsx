
import { useCallback, useEffect, useState } from 'react';

import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import CreateTripForm from '@/features/trips/components/CreateTripForm';
import TripCard from '@/features/trips/components/TripCard';
import TripDetails from '@/features/trips/components/TripDetails';

import type { Trip } from '@/features/trips/mock-trips';
import { fetchTripsMock } from '@/features/trips/trips-service';
import type { CreateTripPayload } from '@/features/trips/trips-api';

export default function TripsScreen() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(
    null
  );

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Tymczasowo pobieramy wyłącznie dane demonstracyjne.
  const loadTrips = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setNotice(null);

    try {
      const data = await fetchTripsMock();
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
  }, []);

  useEffect(() => {
    void loadTrips();
  }, [loadTrips]);

  // Tworzenie podróży bez połączenia z API.
  async function handleCreateTrip(payload: CreateTripPayload) {
    const createdTrip: Trip = {
      id: `demo-${Date.now()}`,
      name: payload.name,
      startDate: payload.startDate,
      endDate: payload.endDate ?? undefined,
      description: payload.description ?? undefined,
    };

    setTrips((currentTrips) =>
      [...currentTrips, createdTrip].sort(
        (a, b) => b.startDate.localeCompare(a.startDate)
      )
    );

    setIsCreateOpen(false);

    setNotice('Podróż została dodana do listy.');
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
        <View style={styles.titleRow}>
          <Text style={styles.title}>
            Moje podróże
          </Text>

          <Pressable
            style={styles.addButton}
            onPress={() => setIsCreateOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Dodaj nową podróż"
          >
            <Text style={styles.addButtonText}>
              + Dodaj
            </Text>
          </Pressable>
        </View>

        <Text style={styles.subtitle}>
          Twoja historia podróżowania
        </Text>

        <Text style={styles.modeLabel}>
          Tryb demonstracyjny
        </Text>
      </View>

      {notice && (
        <View style={styles.noticeBox}>
          <Text style={styles.noticeText}>
            {notice}
          </Text>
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

      {/* Ekran szczegółów podróży */}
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

      {/* Formularz dodawania podróży */}
      {isCreateOpen && (
        <CreateTripForm
          isDemo={true}
          onCancel={() => setIsCreateOpen(false)}
          onCreate={handleCreateTrip}
        />
      )}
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0F172A',
    flexShrink: 1,
  },
  addButton: {
    backgroundColor: '#2563EB',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 15,
    color: '#64748B',
    marginTop: 6,
  },
  modeLabel: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 10,
  },
  noticeBox: {
    marginHorizontal: 20,
    marginBottom: 14,
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#ECFDF5',
  },
  noticeText: {
    color: '#047857',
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
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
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
