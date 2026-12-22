import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import { getApiErrorMessage } from '@/lib/api-errors';
import { useAuth } from '@/features/auth/auth-context';

import AddTripPointForm from '@/features/trips/components/AddTripPointForm';
import CreateTripForm from '@/features/trips/components/CreateTripForm';
import EditTripPointForm from '@/features/trips/components/EditTripPointForm';
import TripCard from '@/features/trips/components/TripCard';
import TripDetails from '@/features/trips/components/TripDetails';

import type { PlaceSuggestion } from '@/features/trips/places-service';
import type { Trip } from '@/features/trips/mock-trips';

import {
  addTripPointInApi,
  deleteTripPointInApi,
  fetchTripPointsFromApi,
  fetchTripSegmentsFromApi,
  reorderTripPointsInApi,
  updateTripPointInApi,
  updateTripSegmentTransportInApi,
  type TripSegment,
  type UpdateTripPointPayload,
} from '@/features/trips/points-api';

import {
  createTripInApi,
  deleteTripInApi,
  fetchTripDetailsFromApi,
  fetchTripsFromApi,
  updateTripInApi,
  type CreateTripPayload,
} from '@/features/trips/trips-api';

import {
  fetchTripMapFromApi,
  type TripMapResponse,
} from '@/features/trips/trips-map-api';

type ActiveModal =
  | { type: 'create' }
  | { type: 'details'; tripId: string }
  | { type: 'edit'; tripId: string }
  | { type: 'add-point'; tripId: string }
  | {
      type: 'edit-point';
      tripId: string;
      pointId: string;
    }
  | null;

type MoveDirection = 'up' | 'down';

function sortTrips(trips: Trip[]): Trip[] {
  return [...trips].sort((a, b) =>
    b.startDate.localeCompare(a.startDate)
  );
}

export default function TripsScreen() {
  const { accessToken } = useAuth();

  const [trips, setTrips] = useState<Trip[]>([]);

  const [tripPointsById, setTripPointsById] = useState<
    Record<string, PlaceSuggestion[]>
  >({});

  const [tripSegmentsById, setTripSegmentsById] = useState<
    Record<string, TripSegment[]>
  >({});

  const [tripMapById, setTripMapById] = useState<
    Record<string, TripMapResponse>
  >({});

  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingDetails, setIsLoadingDetails] =
    useState(false);
  const [isPreparingEdit, setIsPreparingEdit] =
    useState(false);
  const [isReordering, setIsReordering] =
    useState(false);
  const [updatingSegmentId, setUpdatingSegmentId] =
    useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [detailsError, setDetailsError] =
    useState<string | null>(null);
  const [reorderError, setReorderError] =
    useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [activeModal, setActiveModal] =
    useState<ActiveModal>(null);

  const [detailsReloadIndex, setDetailsReloadIndex] =
    useState(0);

  const requestIdRef = useRef(0);

  const activeTrip =
    activeModal?.type === 'details' ||
    activeModal?.type === 'edit' ||
    activeModal?.type === 'add-point' ||
    activeModal?.type === 'edit-point'
      ? trips.find(
          (trip) => trip.id === activeModal.tripId
        ) ?? null
      : null;

  const editingPoint =
    activeModal?.type === 'edit-point'
      ? tripPointsById[activeModal.tripId]?.find(
          (point) =>
            String(point.id) === activeModal.pointId
        ) ?? null
      : null;

  const detailsTripId =
    activeModal?.type === 'details'
      ? activeModal.tripId
      : null;

  const loadTrips = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    setIsLoading(true);
    setError(null);
    setNotice(null);

    try {
      if (!accessToken) {
        throw new Error('Brak aktywnej sesji.');
      }

      const data = await fetchTripsFromApi(accessToken);

      if (requestId !== requestIdRef.current) {
        return;
      }

      setTrips(sortTrips(data));
      setTripPointsById({});
      setTripSegmentsById({});
      setTripMapById({});
    } catch (err) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      setTrips([]);
      setTripPointsById({});
      setTripSegmentsById({});
      setTripMapById({});
      setActiveModal(null);

      setError(getApiErrorMessage(err));
    } finally {
      if (requestId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, [accessToken]);

  useEffect(() => {
    void loadTrips();

    return () => {
      requestIdRef.current += 1;
    };
  }, [loadTrips]);

  useEffect(() => {
    if (!detailsTripId) {
      return;
    }

    let cancelled = false;
    const tripId = detailsTripId;

    setIsLoadingDetails(true);
    setDetailsError(null);
    setReorderError(null);

    async function loadDetails() {
      if (!accessToken) {
        throw new Error(
          'Brak aktywnej sesji. Zaloguj się ponownie.'
        );
      }

      const [fullTrip, points, segments, map] =
        await Promise.all([
          fetchTripDetailsFromApi(accessToken, tripId),
          fetchTripPointsFromApi(accessToken, tripId),
          fetchTripSegmentsFromApi(accessToken, tripId),
          fetchTripMapFromApi(accessToken, tripId),
        ]);

      if (cancelled) {
        return;
      }

      setTrips((currentTrips) =>
        currentTrips.map((trip) =>
          trip.id === tripId ? fullTrip : trip
        )
      );

      setTripPointsById((current) => ({
        ...current,
        [tripId]: points,
      }));

      setTripSegmentsById((current) => ({
        ...current,
        [tripId]: segments,
      }));

      setTripMapById((current) => ({
        ...current,
        [tripId]: map,
      }));
    }

    void loadDetails()
      .catch((err: unknown) => {
        if (!cancelled) {
          setDetailsError(getApiErrorMessage(err));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingDetails(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [detailsTripId, accessToken, detailsReloadIndex]);

  function openCreateForm() {
    setNotice(null);
    setActiveModal({ type: 'create' });
  }

  function openTripDetails(trip: Trip) {
    setIsLoadingDetails(true);
    setDetailsError(null);
    setReorderError(null);

    setActiveModal({
      type: 'details',
      tripId: trip.id,
    });
  }

  async function openEditForm(tripId: string) {
    if (isPreparingEdit || isReordering) {
      return;
    }

    if (!accessToken) {
      Alert.alert(
        'Brak sesji',
        'Zaloguj się ponownie.'
      );
      return;
    }

    setIsPreparingEdit(true);

    try {
      const fullTrip = await fetchTripDetailsFromApi(
        accessToken,
        tripId
      );

      setTrips((currentTrips) =>
        currentTrips.map((trip) =>
          trip.id === tripId ? fullTrip : trip
        )
      );

      setActiveModal({
        type: 'edit',
        tripId,
      });
    } catch (err) {
      Alert.alert(
        'Nie udało się otworzyć edycji',
        getApiErrorMessage(err)
      );
    } finally {
      setIsPreparingEdit(false);
    }
  }

  function openAddPointForm(tripId: string) {
    if (isReordering) {
      return;
    }

    setActiveModal({
      type: 'add-point',
      tripId,
    });
  }

  function openEditPointForm(point: PlaceSuggestion) {
    if (
      activeModal?.type !== 'details' ||
      isReordering
    ) {
      return;
    }

    setActiveModal({
      type: 'edit-point',
      tripId: activeModal.tripId,
      pointId: String(point.id),
    });
  }

  function closeModal() {
    if (
      isPreparingEdit ||
      isReordering ||
      updatingSegmentId !== null
    ) {
      return;
    }

    setActiveModal(null);
  }

  function goBackToDetails(tripId: string) {
    setIsLoadingDetails(true);
    setDetailsError(null);
    setReorderError(null);

    setActiveModal({
      type: 'details',
      tripId,
    });
  }

  function handleModalBack() {
    if (
      isPreparingEdit ||
      isReordering ||
      updatingSegmentId !== null
    ) {
      return;
    }

    if (
      activeModal?.type === 'edit' ||
      activeModal?.type === 'add-point' ||
      activeModal?.type === 'edit-point'
    ) {
      goBackToDetails(activeModal.tripId);
    } else {
      closeModal();
    }
  }

  async function handleCreateTrip(
    payload: CreateTripPayload
  ) {
    if (!accessToken) {
      throw new Error(
        'Brak aktywnej sesji. Zaloguj się ponownie.'
      );
    }

    const createdTrip = await createTripInApi(
      accessToken,
      payload
    );

    setTrips((currentTrips) =>
      sortTrips([...currentTrips, createdTrip])
    );

    setActiveModal(null);

    setNotice(
      `Podróż „${createdTrip.name}” została zapisana w bazie danych.`
    );
  }

  async function handleUpdateTrip(
    payload: CreateTripPayload
  ) {
    if (activeModal?.type !== 'edit') {
      throw new Error(
        'Nie wybrano podróży do edycji.'
      );
    }

    if (!accessToken) {
      throw new Error(
        'Brak aktywnej sesji. Zaloguj się ponownie.'
      );
    }

    const tripId = activeModal.tripId;

    const updatedTrip = await updateTripInApi(
      accessToken,
      tripId,
      payload
    );

    setTrips((currentTrips) =>
      sortTrips(
        currentTrips.map((trip) =>
          trip.id === tripId
            ? updatedTrip
            : trip
        )
      )
    );

    setNotice(
      `Zmiany w podróży „${updatedTrip.name}” zostały zapisane w bazie danych.`
    );

    goBackToDetails(tripId);
  }

  async function handleAddTripPoint(
    place: PlaceSuggestion
  ) {
    if (activeModal?.type !== 'add-point') {
      throw new Error(
        'Nie wybrano podróży do dodania punktu.'
      );
    }

    if (!accessToken) {
      throw new Error(
        'Brak aktywnej sesji. Zaloguj się ponownie.'
      );
    }

    const tripId = activeModal.tripId;

    if (!trips.some((trip) => trip.id === tripId)) {
      throw new Error(
        'Nie znaleziono wybranej podróży.'
      );
    }

    const savedPoint = await addTripPointInApi(
      accessToken,
      tripId,
      place
    );

    setTripPointsById((current) => ({
      ...current,
      [tripId]: [
        ...(current[tripId] ?? []),
        savedPoint,
      ],
    }));

    setNotice(
      `Punkt „${savedPoint.name}” został zapisany w bazie danych.`
    );
    return savedPoint;
  }

  async function handleUpdateTripPoint(
    payload: UpdateTripPointPayload
  ) {
    if (activeModal?.type !== 'edit-point') {
      throw new Error(
        'Nie wybrano punktu do edycji.'
      );
    }

    if (!accessToken) {
      throw new Error(
        'Brak aktywnej sesji. Zaloguj się ponownie.'
      );
    }

    const { tripId, pointId } = activeModal;

    const updatedPoint = await updateTripPointInApi(
      accessToken,
      tripId,
      pointId,
      payload
    );

    setTripPointsById((current) => ({
      ...current,
      [tripId]: (current[tripId] ?? []).map(
        (point) =>
          String(point.id) === pointId
            ? updatedPoint
            : point
      ),
    }));

    setNotice(
      `Punkt „${updatedPoint.name}” został zaktualizowany.`
    );

    goBackToDetails(tripId);
  }

  async function handleDeleteTripPoint(
    pointId: string
  ) {
    if (activeModal?.type !== 'details') {
      throw new Error('Nie wybrano podróży.');
    }

    if (!accessToken) {
      throw new Error(
        'Brak aktywnej sesji. Zaloguj się ponownie.'
      );
    }

    const tripId = activeModal.tripId;
    const points = tripPointsById[tripId] ?? [];

    const point = points.find(
      (item) => String(item.id) === pointId
    );

    if (!point) {
      throw new Error(
        'Nie znaleziono punktu podróży.'
      );
    }

    await deleteTripPointInApi(
      accessToken,
      tripId,
      pointId
    );

    setTripPointsById((current) => ({
      ...current,
      [tripId]: (current[tripId] ?? []).filter(
        (item) => String(item.id) !== pointId
      ),
    }));

    setNotice(
      `Punkt „${point.name}” został usunięty.`
    );

    setDetailsReloadIndex(
      (current) => current + 1
    );
  }

  async function handleMoveTripPoint(
    pointId: string,
    direction: MoveDirection
  ) {
    if (
      activeModal?.type !== 'details' ||
      isReordering ||
      !accessToken
    ) {
      return;
    }

    const tripId = activeModal.tripId;
    const points = tripPointsById[tripId] ?? [];

    const currentIndex = points.findIndex(
      (point) => String(point.id) === pointId
    );

    const nextIndex =
      currentIndex + (direction === 'up' ? -1 : 1);

    if (
      currentIndex < 0 ||
      nextIndex < 0 ||
      nextIndex >= points.length
    ) {
      return;
    }

    const reordered = [...points];

    [reordered[currentIndex], reordered[nextIndex]] = [
      reordered[nextIndex],
      reordered[currentIndex],
    ];

    setIsReordering(true);
    setReorderError(null);

    try {
      const savedPoints = await reorderTripPointsInApi(
        accessToken,
        tripId,
        reordered.map((point) => String(point.id))
      );

      setTripPointsById((current) => ({
        ...current,
        [tripId]: savedPoints,
      }));

      try {
        const [freshPoints, freshSegments] =
          await Promise.all([
            fetchTripPointsFromApi(accessToken, tripId),
            fetchTripSegmentsFromApi(accessToken, tripId),
          ]);

        setTripPointsById((current) => ({
          ...current,
          [tripId]: freshPoints,
        }));

        setTripSegmentsById((current) => ({
          ...current,
          [tripId]: freshSegments,
        }));
      } catch {
        setTripSegmentsById((current) => ({
          ...current,
          [tripId]: [],
        }));

        setReorderError(
          'Kolejność została zapisana, ale nie udało się odświeżyć odcinków. Otwórz podróż ponownie.'
        );
      }
    } catch (err) {
      setReorderError(
        `Nie udało się zapisać kolejności. ${getApiErrorMessage(err)}`
      );
    } finally {
      setIsReordering(false);
    }
  }

  async function handleChangeTripSegmentTransport(
    segmentId: string,
    transportType: TripSegment['transportType']
  ) {
    if (
      activeModal?.type !== 'details' ||
      isReordering ||
      updatingSegmentId !== null
    ) {
      throw new Error(
        'Nie można teraz zmienić środka transportu.'
      );
    }

    if (!accessToken) {
      throw new Error(
        'Brak aktywnej sesji. Zaloguj się ponownie.'
      );
    }

    const tripId = activeModal.tripId;
    const currentSegments =
      tripSegmentsById[tripId] ?? [];

    if (
      !currentSegments.some(
        (segment) => String(segment.id) === segmentId
      )
    ) {
      throw new Error(
        'Nie znaleziono wybranego odcinka.'
      );
    }

    setUpdatingSegmentId(segmentId);

    try {
      const updatedSegment =
        await updateTripSegmentTransportInApi(
          accessToken,
          tripId,
          segmentId,
          transportType
        );

      setTripSegmentsById((current) => ({
        ...current,
        [tripId]: (current[tripId] ?? []).map(
          (segment) =>
            segment.id === updatedSegment.id
              ? updatedSegment
              : segment
        ),
      }));

      const freshMap = await fetchTripMapFromApi(
        accessToken,
        tripId
      );

      setTripMapById((current) => ({
        ...current,
        [tripId]: freshMap,
      }));
    } finally {
      setUpdatingSegmentId(null);
    }
  }

  async function handleDeleteTrip(tripId: string) {
    if (
      activeModal?.type !== 'details' ||
      activeModal.tripId !== tripId
    ) {
      throw new Error(
        'Nie wybrano podróży do usunięcia.'
      );
    }

    if (!accessToken) {
      throw new Error(
        'Brak aktywnej sesji. Zaloguj się ponownie.'
      );
    }

    const existingTrip = trips.find(
      (trip) => trip.id === tripId
    );

    if (!existingTrip) {
      throw new Error(
        'Nie znaleziono wybranej podróży.'
      );
    }

    await deleteTripInApi(accessToken, tripId);

    setTrips((currentTrips) =>
      currentTrips.filter(
        (trip) => trip.id !== tripId
      )
    );

    setTripPointsById((current) => {
      const next = { ...current };
      delete next[tripId];
      return next;
    });

    setTripSegmentsById((current) => {
      const next = { ...current };
      delete next[tripId];
      return next;
    });

    setTripMapById((current) => {
      const next = { ...current };
      delete next[tripId];
      return next;
    });

    setActiveModal(null);

    setNotice(
      `Podróż „${existingTrip.name}” została usunięta z bazy danych.`
    );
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
          Lista pobierana z TravelOnTheGravel API
        </Text>
      </View>

      {notice ? (
        <View style={styles.noticeBox}>
          <Text style={styles.noticeText}>
            {notice}
          </Text>
        </View>
      ) : null}

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator
            size="large"
            color="#2563EB"
          />

          <Text style={styles.message}>
            Pobieranie podróży z serwera...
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
              onPress={() =>
                openTripDetails(item)
              }
            />
          )}
          contentContainerStyle={
            styles.listContent
          }
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyTitle}>
                Nie masz jeszcze podróży
              </Text>

              <Text style={styles.message}>
                Twoje konto nie ma zapisanych
                podróży w bazie danych.
              </Text>
            </View>
          }
          refreshing={isLoading}
          onRefresh={() => void loadTrips()}
        />
      )}

      <Modal
        visible={activeModal !== null}
        animationType="slide"
        onRequestClose={handleModalBack}
      >
        {activeModal?.type === 'create' ? (
          <CreateTripForm
            isDemo={false}
            onCancel={closeModal}
            onSubmit={handleCreateTrip}
          />
        ) : null}

        {activeModal?.type === 'details' &&
        activeTrip ? (
          isLoadingDetails || isPreparingEdit ? (
            <SafeAreaView style={styles.center}>
              <ActivityIndicator
                size="large"
                color="#2563EB"
              />

              <Text style={styles.message}>
                Pobieranie szczegółów podróży...
              </Text>
            </SafeAreaView>
          ) : detailsError ? (
            <SafeAreaView style={styles.center}>
              <Text style={styles.errorTitle}>
                Nie udało się pobrać podróży
              </Text>

              <Text style={styles.message}>
                {detailsError}
              </Text>

              <Pressable
                style={styles.retryButton}
                onPress={() =>
                  setDetailsReloadIndex(
                    (current) => current + 1
                  )
                }
              >
                <Text style={styles.primaryButtonText}>
                  Spróbuj ponownie
                </Text>
              </Pressable>

              <Pressable
                style={styles.secondaryButton}
                onPress={closeModal}
              >
                <Text style={styles.secondaryButtonText}>
                  Wróć do listy
                </Text>
              </Pressable>
            </SafeAreaView>
          ) : (
            <TripDetails
              canManage
              trip={activeTrip}
              onBack={closeModal}
              onEdit={() =>
                void openEditForm(activeTrip.id)
              }
              onDelete={handleDeleteTrip}
              points={
                tripPointsById[activeTrip.id] ?? []
              }
              segments={
                tripSegmentsById[activeTrip.id] ?? []
              }
              map={
                tripMapById[activeTrip.id] ?? null
              }
              onAddPoint={() =>
                openAddPointForm(activeTrip.id)
              }
              onEditPoint={openEditPointForm}
              onDeletePoint={handleDeleteTripPoint}
              onMovePoint={handleMoveTripPoint}
              onChangeSegmentTransport={
                handleChangeTripSegmentTransport
              }
              isReordering={isReordering}
              reorderError={reorderError}
              updatingSegmentId={updatingSegmentId}
            />
          )
        ) : null}

        {activeModal?.type === 'edit' &&
        activeTrip ? (
          <CreateTripForm
            key={activeTrip.id}
            isDemo={false}
            initialTrip={activeTrip}
            onCancel={() =>
              goBackToDetails(activeTrip.id)
            }
            onSubmit={handleUpdateTrip}
          />
        ) : null}

        {activeModal?.type === 'add-point' &&
        activeTrip ? (
          <AddTripPointForm
            key={activeTrip.id}
            tripName={activeTrip.name}
            points={
              tripPointsById[activeTrip.id] ?? []
            }
            onCancel={() =>
              goBackToDetails(activeTrip.id)
            }
            onSave={handleAddTripPoint}
          />
        ) : null}

        {activeModal?.type === 'edit-point' &&
        activeTrip &&
        editingPoint ? (
          <EditTripPointForm
            key={`${activeModal.tripId}-${activeModal.pointId}`}
            tripName={activeTrip.name}
            point={editingPoint}
            onCancel={() =>
              goBackToDetails(activeTrip.id)
            }
            onSubmit={handleUpdateTripPoint}
          />
        ) : null}

        {activeModal !== null &&
          activeModal.type !== 'create' &&
          (!activeTrip ||
            (activeModal.type === 'edit-point' &&
              !editingPoint)) && (
            <SafeAreaView style={styles.center}>
              <Text style={styles.errorTitle}>
                Nie znaleziono wybranych danych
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
    color: '#047857',
    marginTop: 10,
    fontWeight: '600',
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
  secondaryButton: {
    marginTop: 14,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  secondaryButtonText: {
    color: '#2563EB',
    fontSize: 14,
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
    textAlign: 'center',
  },
});
