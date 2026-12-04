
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

type ActiveModal =
  | { type: 'create' }
  | { type: 'details'; tripId: string }
  | { type: 'edit'; tripId: string }
  | null;

function sortTrips(trips: Trip[]): Trip[] {
  return [...trips].sort((a, b) =>
    b.startDate.localeCompare(a.startDate)
  );
}

export default function TripsScreen() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [activeModal, setActiveModal] =
    useState<ActiveModal>(null);

  const activeTrip =
    activeModal?.type === 'details' ||
    activeModal?.type === 'edit'
      ? trips.find(
          (trip) => trip.id === activeModal.tripId
        ) ?? null
      : null;

  const loadTrips = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setNotice(null);

    try {
      const data = await fetchTripsMock();
      setTrips(sortTrips(data));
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

  function openCreateForm() {
    setNotice(null);
    setActiveModal({ type: 'create' });
  }

  function openTripDetails(trip: Trip) {
    setActiveModal({
      type: 'details',
      tripId: trip.id,
    });
  }

  function openEditForm(tripId: string) {
    setActiveModal({
      type: 'edit',
      tripId,
    });
  }

  function closeModal() {
    setActiveModal(null);
  }

  function goBackFromEdit(tripId: string) {
    setActiveModal({
      type: 'details',
      tripId,
    });
  }

  function handleModalBack() {
    if (activeModal?.type === 'edit') {
      goBackFromEdit(activeModal.tripId);
    } else {
      closeModal();
    }
  }

  // Dodawanie podróży w trybie demo.
  async function handleCreateTrip(payload: CreateTripPayload) {
    const createdTrip: Trip = {
      id: `demo-${Date.now()}`,
      name: payload.name,
      startDate: payload.startDate,
      endDate: payload.endDate ?? undefined,
      description: payload.description ?? undefined,
    };

    setTrips((currentTrips) =>
      sortTrips([...currentTrips, createdTrip])
    );

    closeModal();

    setNotice('Podróż została dodana do listy.');
  }

  // Edycja podróży w trybie demo.
  async function handleUpdateTrip(payload: CreateTripPayload) {
    if (activeModal?.type !== 'edit') {
      throw new Error('Nie wybrano podróży do edycji.');
    }

    const tripId = activeModal.tripId;

    const existingTrip = trips.find(
      (trip) => trip.id === tripId
    );

    if (!existingTrip) {
      throw new Error('Nie znaleziono wybranej podróży.');
    }

    const updatedTrip: Trip = {
      ...existingTrip,
      name: payload.name,
      startDate: payload.startDate,
      endDate: payload.endDate ?? undefined,
      description: payload.description ?? undefined,
    };

    setTrips((currentTrips) =>
      sortTrips(
        currentTrips.map((trip) =>
          trip.id === tripId ? updatedTrip : trip
        )
      )
    );

    setNotice('Zmiany w podróży zostały zapisane.');

    setActiveModal({
      type: 'details',
      tripId,
    });
  }

  // Usuwanie podróży w trybie demonstracyjnym.
  async function handleDeleteTrip(tripId: string) {
    if (
      activeModal?.type !== 'details' ||
      activeModal.tripId !== tripId
    ) {
      throw new Error('Nie wybrano podróży do usunięcia.');
    }

    const existingTrip = trips.find(
      (trip) => trip.id === tripId
    );

    if (!existingTrip) {
      throw new Error('Nie znaleziono wybranej podróży.');
    }

    // Gdy podłączymy API, najpierw wywołamy tutaj
    // DELETE /api/trips/{id}.
    // Dopiero po sukcesie serwera usuniemy element z listy.

    setTrips((currentTrips) =>
      currentTrips.filter((trip) => trip.id !== tripId)
    );

    setNotice(
      `Podróż „${existingTrip.name}” została usunięta z listy.`
    );

    // Zamykamy szczegóły i wracamy do listy.
    setActiveModal(null);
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
            onPress={openCreateForm}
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

      <Modal
        visible={activeModal !== null}
        animationType="slide"
        onRequestClose={handleModalBack}
      >
        {activeModal?.type === 'create' ? (
          <CreateTripForm
            isDemo={true}
            onCancel={closeModal}
            onSubmit={handleCreateTrip}
          />
        ) : null}

        {activeModal?.type === 'details' && activeTrip ? (
          <TripDetails
            trip={activeTrip}
            onBack={closeModal}
            onEdit={() => openEditForm(activeTrip.id)}
            onDelete={handleDeleteTrip}
          />
        ) : null}

        {activeModal?.type === 'edit' && activeTrip ? (
          <CreateTripForm
            key={activeTrip.id}
            isDemo={true}
            initialTrip={activeTrip}
            onCancel={() => goBackFromEdit(activeTrip.id)}
            onSubmit={handleUpdateTrip}
          />
        ) : null}

        {activeModal?.type !== 'create' &&
          activeModal !== null &&
          !activeTrip && (
            <SafeAreaView style={styles.center}>
              <Text style={styles.errorTitle}>
                Nie znaleziono podróży
              </Text>

              <Pressable
                style={styles.retryButton}
                onPress={closeModal}
              >
                <Text style={styles.primaryButtonText}>
                  Wróć do listy
                </Text>
              </Pressable>
            </SafeAreaView>
          )}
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
    backgroundColor: '#F8FAFC',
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
    textAlign: 'center',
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
