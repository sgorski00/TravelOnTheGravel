
import { getApiErrorMessage } from '@/lib/api-errors';
import { useState } from 'react';

import {
  ActivityIndicator,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import type { Trip } from '../mock-trips';
import type { PlaceSuggestion } from '../places-service';
import TripMap from './TripMap';
import type { TripMapResponse } from '../trips-map-api';
import {
  TRIP_TRANSPORT_TYPES,
  type TripSegment,
} from '../points-api';

type MoveDirection = 'up' | 'down';

type DetailItem =
  | {
      kind: 'point';
      point: PlaceSuggestion;
      index: number;
    }
  | {
      kind: 'segment';
      segment: TripSegment;
      index: number;
    };

type DetailSection = {
  kind: 'points' | 'segments';
  title: string;
  data: DetailItem[];
};

type TripDetailsProps = {
  trip: Trip;
  notice?: string | null;
  canManage?: boolean;
  onBack: () => void;
  onEdit: () => void;
  onDelete: (tripId: string) => Promise<void>;
  points: PlaceSuggestion[];
  segments?: TripSegment[];
  map?: TripMapResponse | null;
  onAddPoint: () => void;
  onEditPoint?: (point: PlaceSuggestion) => void;
  onDeletePoint?: (pointId: string) => Promise<void>;
  onMovePoint?: (
    pointId: string,
    direction: MoveDirection
  ) => Promise<void>;
  onChangeSegmentTransport?: (
    segmentId: string,
    transportType: TripSegment['transportType']
  ) => Promise<void>;
  isReordering?: boolean;
  reorderError?: string | null;
  updatingSegmentId?: string | null;
};

function formatDate(date: string): string {
  const parts = date.slice(0, 10).split('-');

  if (parts.length !== 3) {
    return date;
  }

  const [year, month, day] = parts;

  return `${day}.${month}.${year}`;
}

function getTransportLabel(
  transportType: TripSegment['transportType']
): string {
  switch (transportType) {
    case 'CAR':
      return 'Samochód';
    case 'PLANE':
      return 'Samolot';
    case 'TRAIN':
      return 'Pociąg';
    case 'OTHER':
      return 'Inny';
    default:
      return 'Nieznany';
  }
}

export default function TripDetails({
  trip,
  notice = null,
  canManage = false,
  onBack,
  onEdit,
  onDelete,
  points,
  segments = [],
  map = null,
  onAddPoint,
  onEditPoint,
  onDeletePoint,
  onMovePoint,
  onChangeSegmentTransport,
  isReordering = false,
  reorderError = null,
  updatingSegmentId = null,
}: TripDetailsProps) {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [deleteError, setDeleteError] =
    useState<string | null>(null);

  const [pointPendingDelete, setPointPendingDelete] =
    useState<PlaceSuggestion | null>(null);

  const [isDeletingPoint, setIsDeletingPoint] =
    useState(false);

  const [deletePointError, setDeletePointError] =
    useState<string | null>(null);

  const [segmentToUpdate, setSegmentToUpdate] =
    useState<TripSegment | null>(null);

  const [segmentUpdateError, setSegmentUpdateError] =
    useState<string | null>(null);

  const pointNames = new Map(
    points.map((point) => [
      String(point.id),
      point.name,
    ])
  );

  const orderedSegments = [...segments].sort((a, b) => {
    const aIndex = points.findIndex(
      (point) =>
        String(point.id) === String(a.fromPointId)
    );

    const bIndex = points.findIndex(
      (point) =>
        String(point.id) === String(b.fromPointId)
    );

    return aIndex - bIndex;
  });

  const sections: DetailSection[] = [
    {
      kind: 'points',
      title: `Punkty podróży (${points.length})`,
      data: points.map((point, index) => ({
        kind: 'point',
        point,
        index,
      })),
    },
    {
      kind: 'segments',
      title: `Odcinki podróży (${orderedSegments.length})`,
      data: orderedSegments.map((segment, index) => ({
        kind: 'segment',
        segment,
        index,
      })),
    },
  ];

  function openDeleteConfirmation() {
    if (!canManage || isReordering) {
      return;
    }

    setDeleteError(null);
    setIsConfirmOpen(true);
  }

  function cancelDelete() {
    if (isDeleting) {
      return;
    }

    setIsConfirmOpen(false);
    setDeleteError(null);
  }

  async function confirmDelete() {
    if (isDeleting || !canManage) {
      return;
    }

    setIsDeleting(true);
    setDeleteError(null);

    try {
      await onDelete(trip.id);
    } catch (err) {
      setDeleteError(
        getApiErrorMessage(err)
      );

      setIsDeleting(false);
    }
  }

  function openPointDeleteConfirmation(
    point: PlaceSuggestion
  ) {
    if (!canManage || !onDeletePoint || isReordering) {
      return;
    }

    setDeletePointError(null);
    setPointPendingDelete(point);
  }

  function cancelPointDelete() {
    if (isDeletingPoint) {
      return;
    }

    setPointPendingDelete(null);
    setDeletePointError(null);
  }

  async function confirmPointDelete() {
    if (
      !canManage ||
      !onDeletePoint ||
      !pointPendingDelete ||
      isDeletingPoint
    ) {
      return;
    }

    setIsDeletingPoint(true);
    setDeletePointError(null);

    try {
      await onDeletePoint(String(pointPendingDelete.id));
      setPointPendingDelete(null);
    } catch (err) {
      setDeletePointError(
        getApiErrorMessage(err)
      );
    } finally {
      setIsDeletingPoint(false);
    }
  }

  function openSegmentTransportPicker(
    segment: TripSegment
  ) {
    if (
      !canManage ||
      !onChangeSegmentTransport ||
      isReordering ||
      updatingSegmentId !== null
    ) {
      return;
    }

    setSegmentUpdateError(null);
    setSegmentToUpdate(segment);
  }

  function cancelSegmentTransportPicker() {
    if (updatingSegmentId !== null) {
      return;
    }

    setSegmentToUpdate(null);
    setSegmentUpdateError(null);
  }

  async function changeSegmentTransport(
    transportType: TripSegment['transportType']
  ) {
    if (
      !segmentToUpdate ||
      !onChangeSegmentTransport ||
      updatingSegmentId !== null
    ) {
      return;
    }

    if (segmentToUpdate.transportType === transportType) {
      cancelSegmentTransportPicker();
      return;
    }

    setSegmentUpdateError(null);

    try {
      await onChangeSegmentTransport(
        String(segmentToUpdate.id),
        transportType
      );
      setSegmentToUpdate(null);
    } catch (error) {
      setSegmentUpdateError(
        getApiErrorMessage(error)
      );
    }
  }

  function renderPoint(
    point: PlaceSuggestion,
    index: number
  ) {
    return (
      <View
        style={[
          styles.pointRow,
          index > 0 && styles.rowBorder,
        ]}
      >
        <View style={styles.pointNumber}>
          <Text style={styles.pointNumberText}>
            {index + 1}
          </Text>
        </View>

        <View style={styles.pointContent}>
          <Text style={styles.pointName}>
            {point.name}
          </Text>

          <Text style={styles.pointCountry}>
            {point.country}
          </Text>

          {canManage &&
            onMovePoint &&
            points.length > 1 && (
              <View style={styles.moveRow}>
                <Pressable
                  style={[
                    styles.moveButton,
                    (index === 0 || isReordering) &&
                      styles.disabledButton,
                  ]}
                  onPress={() =>
                    void onMovePoint(
                      String(point.id),
                      'up'
                    )
                  }
                  disabled={
                    index === 0 || isReordering
                  }
                  accessibilityRole="button"
                  accessibilityLabel={
                    `Przesuń ${point.name} w górę`
                  }
                >
                  <Text style={styles.moveButtonText}>
                    ↑ W górę
                  </Text>
                </Pressable>

                <Pressable
                  style={[
                    styles.moveButton,
                    (index === points.length - 1 ||
                      isReordering) &&
                      styles.disabledButton,
                  ]}
                  onPress={() =>
                    void onMovePoint(
                      String(point.id),
                      'down'
                    )
                  }
                  disabled={
                    index === points.length - 1 ||
                    isReordering
                  }
                  accessibilityRole="button"
                  accessibilityLabel={
                    `Przesuń ${point.name} w dół`
                  }
                >
                  <Text style={styles.moveButtonText}>
                    ↓ W dół
                  </Text>
                </Pressable>
              </View>
            )}

          {canManage &&
            onEditPoint &&
            onDeletePoint && (
              <View style={styles.pointActions}>
                <Pressable
                  style={styles.pointEditButton}
                  onPress={() => onEditPoint(point)}
                  disabled={isReordering}
                  accessibilityRole="button"
                  accessibilityLabel={
                    `Edytuj punkt ${point.name}`
                  }
                >
                  <Text style={styles.pointEditText}>
                    Edytuj
                  </Text>
                </Pressable>

                <Pressable
                  style={styles.pointDeleteButton}
                  onPress={() =>
                    openPointDeleteConfirmation(point)
                  }
                  disabled={isReordering}
                  accessibilityRole="button"
                  accessibilityLabel={
                    `Usuń punkt ${point.name}`
                  }
                >
                  <Text style={styles.pointDeleteText}>
                    Usuń
                  </Text>
                </Pressable>
              </View>
            )}
        </View>
      </View>
    );
  }

  function renderSegment(
    segment: TripSegment,
    index: number
  ) {
    return (
      <View
        style={[
          styles.segmentRow,
          index > 0 && styles.rowBorder,
        ]}
      >
        <Text style={styles.segmentTitle}>
          {pointNames.get(
            String(segment.fromPointId)
          ) ?? 'Nieznany punkt'}
          {' → '}
          {pointNames.get(
            String(segment.toPointId)
          ) ?? 'Nieznany punkt'}
        </Text>

        <Text style={styles.segmentDetails}>
          {getTransportLabel(segment.transportType)}
          {' • '}
          {(segment.distanceMeters / 1000).toFixed(1)}
          {' km'}
        </Text>

        {segment.isFallback && (
          <Text style={styles.fallbackText}>
            Trasa przybliżona
          </Text>
        )}

        {canManage && onChangeSegmentTransport && (
          <Pressable
            style={[
              styles.transportChangeButton,
              (isReordering ||
                updatingSegmentId !== null) &&
                styles.disabledButton,
            ]}
            onPress={() =>
              openSegmentTransportPicker(segment)
            }
            disabled={
              isReordering || updatingSegmentId !== null
            }
            accessibilityRole="button"
            accessibilityLabel={
              `Zmień środek transportu dla odcinka ${
                pointNames.get(
                  String(segment.fromPointId)
                ) ?? 'Nieznany punkt'
              } – ${
                pointNames.get(
                  String(segment.toPointId)
                ) ?? 'Nieznany punkt'
              }`
            }
          >
            <Text style={styles.transportChangeText}>
              Zmień środek transportu
            </Text>
          </Pressable>
        )}
      </View>
    );
  }

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top', 'bottom', 'left', 'right']}
    >
      <View style={styles.header}>
        <Pressable
          onPress={onBack}
          disabled={
            isReordering || updatingSegmentId !== null
          }
          accessibilityRole="button"
          accessibilityLabel="Wróć do listy podróży"
          hitSlop={12}
        >
          <Text style={styles.backButton}>
            ← Podróże
          </Text>
        </Pressable>

        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>
            Szczegóły podróży
          </Text>

          {canManage && (
            <Pressable
              style={styles.editButton}
              onPress={onEdit}
              disabled={isReordering}
              accessibilityRole="button"
              accessibilityLabel="Edytuj podróż"
            >
              <Text style={styles.editButtonText}>
                Edytuj
              </Text>
            </Pressable>
          )}
        </View>
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(item) =>
          item.kind === 'point'
            ? `point-${String(item.point.id)}`
            : `segment-${String(item.segment.id)}`
        }
        renderItem={({ item }) =>
          item.kind === 'point'
            ? renderPoint(item.point, item.index)
            : renderSegment(item.segment, item.index)
        }
        renderSectionHeader={({ section }) => (
          <Text style={styles.sectionTitle}>
            {section.title}
          </Text>
        )}
        renderSectionFooter={({ section }) =>
          section.kind === 'points' ? (
            <View style={styles.sectionFooter}>
              {points.length === 0 && (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyTitle}>
                    Brak punktów podróży
                  </Text>

                  <Text style={styles.emptyDescription}>
                    Dodaj pierwsze odwiedzone miejsce, aby
                    rozpocząć tworzenie trasy podróży.
                  </Text>
                </View>
              )}

              {isReordering && (
                <View style={styles.savingRow}>
                  <ActivityIndicator color="#2563EB" />

                  <Text style={styles.savingText}>
                    Zapisywanie kolejności punktów...
                  </Text>
                </View>
              )}

              {reorderError && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>
                    {reorderError}
                  </Text>
                </View>
              )}

              {canManage && (
                <Pressable
                  style={[
                    styles.addPointButton,
                    isReordering &&
                      styles.disabledButton,
                  ]}
                  onPress={onAddPoint}
                  disabled={isReordering}
                  accessibilityRole="button"
                  accessibilityLabel="Dodaj punkt podróży"
                >
                  <Text style={styles.addPointButtonText}>
                    + Dodaj punkt podróży
                  </Text>
                </Pressable>
              )}

              <Text style={styles.pointsHint}>
                Punkty i ich kolejność są zapisywane
                w bazie danych.
              </Text>
            </View>
          ) : orderedSegments.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyDescription}>
                Brak dostępnych odcinków podróży.
              </Text>
            </View>
          ) : (
            <View style={styles.sectionFooter} />
          )
        }
        ListHeaderComponent={
          <View>
            {notice ? (
              <View
                style={styles.noticeBox}
                accessibilityLiveRegion="polite"
              >
                <Text style={styles.noticeText}>
                  {notice}
                </Text>
              </View>
            ) : null}

            <View style={styles.hero}>
              <Text style={styles.caption}>
                TWOJA PODRÓŻ
              </Text>

              <Text style={styles.tripName}>
                {trip.name}
              </Text>

              <Text style={styles.tripId}>
                Identyfikator: {trip.id}
              </Text>
            </View>

            <Text style={styles.sectionTitle}>
              Informacje podstawowe
            </Text>

            <View style={styles.infoCard}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>
                  Data rozpoczęcia
                </Text>

                <Text style={styles.infoValue}>
                  {formatDate(trip.startDate)}
                </Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>
                  Data zakończenia
                </Text>

                <Text style={styles.infoValue}>
                  {trip.endDate
                    ? formatDate(trip.endDate)
                    : 'Nie podano'}
                </Text>
              </View>
            </View>

            <Text style={styles.sectionTitle}>
              Opis podróży
            </Text>

            <View style={styles.infoCard}>
              <Text style={styles.description}>
                {trip.description?.trim()
                  ? trip.description
                  : 'Brak opisu dla tej podróży.'}
              </Text>
            </View>

            <Text style={styles.sectionTitle}>
              Mapa podróży
            </Text>

            <TripMap map={map} />
          </View>
        }
        ListFooterComponent={
          canManage ? (
            <View style={styles.listFooter}>
              <Pressable
                style={[
                  styles.deleteButton,
                  isReordering &&
                    styles.disabledButton,
                ]}
                onPress={openDeleteConfirmation}
                disabled={isReordering}
                accessibilityRole="button"
                accessibilityLabel="Usuń podróż"
              >
                <Text style={styles.deleteButtonText}>
                  Usuń podróż
                </Text>
              </Pressable>

              <Text style={styles.deleteHint}>
                Usunięcie wymaga potwierdzenia.
              </Text>
            </View>
          ) : (
            <View style={styles.listFooter} />
          )
        }
        contentContainerStyle={styles.content}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        initialNumToRender={12}
        maxToRenderPerBatch={12}
        windowSize={7}
      />

      {isConfirmOpen && (
        <View style={styles.confirmOverlay}>
          <View style={styles.confirmCard}>
            <Text style={styles.confirmTitle}>
              Usunąć podróż?
            </Text>

            <Text style={styles.confirmMessage}>
              Czy na pewno chcesz usunąć podróż
              {' „'}{trip.name}{'”?'}
            </Text>

            <Text style={styles.warning}>
              Podróż oraz wszystkie jej punkty i odcinki
              zostaną trwale usunięte z bazy danych.
              Tej operacji nie można cofnąć.
            </Text>

            {deleteError && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>
                  {deleteError}
                </Text>
              </View>
            )}

            <View style={styles.confirmButtons}>
              <Pressable
                style={styles.cancelButton}
                onPress={cancelDelete}
                disabled={isDeleting}
                accessibilityRole="button"
              >
                <Text style={styles.cancelButtonText}>
                  Anuluj
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.confirmDeleteButton,
                  isDeleting &&
                    styles.disabledButton,
                ]}
                onPress={() => void confirmDelete()}
                disabled={isDeleting}
                accessibilityRole="button"
              >
                {isDeleting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.confirmDeleteText}>
                    Usuń
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      )}

      {pointPendingDelete && (
        <View style={styles.confirmOverlay}>
          <View style={styles.confirmCard}>
            <Text style={styles.confirmTitle}>
              Usunąć punkt?
            </Text>

            <Text style={styles.confirmMessage}>
              Czy na pewno chcesz usunąć punkt
              {' „'}{pointPendingDelete.name}{'”?'}
            </Text>

            <Text style={styles.warning}>
              Punkt zostanie trwale usunięty z bazy danych.
              Odcinki podróży zostaną zaktualizowane.
            </Text>

            {deletePointError && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>
                  {deletePointError}
                </Text>
              </View>
            )}

            <View style={styles.confirmButtons}>
              <Pressable
                style={styles.cancelButton}
                onPress={cancelPointDelete}
                disabled={isDeletingPoint}
                accessibilityRole="button"
              >
                <Text style={styles.cancelButtonText}>
                  Anuluj
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.confirmDeleteButton,
                  isDeletingPoint &&
                    styles.disabledButton,
                ]}
                onPress={() => void confirmPointDelete()}
                disabled={isDeletingPoint}
                accessibilityRole="button"
              >
                {isDeletingPoint ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.confirmDeleteText}>
                    Usuń punkt
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      )}

      {segmentToUpdate && (
        <View style={styles.confirmOverlay}>
          <View style={styles.confirmCard}>
            <Text style={styles.confirmTitle}>
              Zmień środek transportu
            </Text>

            <Text style={styles.confirmMessage}>
              {pointNames.get(
                String(segmentToUpdate.fromPointId)
              ) ?? 'Nieznany punkt'}
              {' → '}
              {pointNames.get(
                String(segmentToUpdate.toPointId)
              ) ?? 'Nieznany punkt'}
            </Text>

            <Text style={styles.transportHint}>
              Zmiana przeliczy dystans i trasę odcinka.
            </Text>

            {segmentUpdateError && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>
                  {segmentUpdateError}
                </Text>
              </View>
            )}

            {updatingSegmentId !== null && (
              <View style={styles.savingRow}>
                <ActivityIndicator color="#2563EB" />

                <Text style={styles.savingText}>
                  Zapisywanie zmiany transportu...
                </Text>
              </View>
            )}

            <View style={styles.transportOptions}>
              {TRIP_TRANSPORT_TYPES.map((transportType) => {
                const isSelected =
                  segmentToUpdate.transportType ===
                  transportType;

                return (
                  <Pressable
                    key={transportType}
                    style={[
                      styles.transportOption,
                      isSelected &&
                        styles.transportOptionSelected,
                      updatingSegmentId !== null &&
                        styles.disabledButton,
                    ]}
                    onPress={() =>
                      void changeSegmentTransport(
                        transportType
                      )
                    }
                    disabled={updatingSegmentId !== null}
                    accessibilityRole="button"
                    accessibilityState={{
                      selected: isSelected,
                      disabled:
                        updatingSegmentId !== null,
                    }}
                    accessibilityLabel={
                      `Wybierz: ${getTransportLabel(
                        transportType
                      )}`
                    }
                  >
                    <Text
                      style={[
                        styles.transportOptionText,
                        isSelected &&
                          styles.transportOptionTextSelected,
                      ]}
                    >
                      {getTransportLabel(transportType)}
                      {isSelected ? ' (obecny)' : ''}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              style={styles.cancelButton}
              onPress={cancelSegmentTransportPicker}
              disabled={updatingSegmentId !== null}
              accessibilityRole="button"
            >
              <Text style={styles.cancelButtonText}>
                Anuluj
              </Text>
            </Pressable>
          </View>
        </View>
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
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backButton: {
    color: '#2563EB',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    flexShrink: 1,
  },
  editButton: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  editButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  noticeBox: {
    marginBottom: 16,
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#ECFDF5',
  },
  noticeText: {
    color: '#047857',
    fontSize: 13,
    fontWeight: '600',
  },
  hero: {
    padding: 22,
    backgroundColor: '#EFF6FF',
    borderRadius: 18,
    marginBottom: 24,
  },
  caption: {
    color: '#2563EB',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },
  tripName: {
    color: '#0F172A',
    fontSize: 26,
    fontWeight: '700',
    marginTop: 10,
  },
  tripId: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 12,
    marginTop: 8,
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 18,
    marginBottom: 24,
  },
  infoRow: {
    gap: 6,
  },
  infoLabel: {
    color: '#64748B',
    fontSize: 13,
  },
  infoValue: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 16,
  },
  description: {
    color: '#475569',
    fontSize: 15,
    lineHeight: 23,
  },
  pointRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#E2E8F0',
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  pointNumber: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointNumberText: {
    color: '#1D4ED8',
    fontSize: 13,
    fontWeight: '700',
  },
  pointContent: {
    flex: 1,
  },
  pointName: {
    color: '#0F172A',
    fontWeight: '700',
    fontSize: 15,
  },
  pointCountry: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 4,
  },
  moveRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  moveButton: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 8,
    minWidth: 85,
    alignItems: 'center',
  },
  moveButtonText: {
    color: '#334155',
    fontWeight: '700',
    fontSize: 13,
  },
  pointActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  pointEditButton: {
    borderRadius: 8,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  pointEditText: {
    color: '#1D4ED8',
    fontWeight: '600',
    fontSize: 13,
  },
  pointDeleteButton: {
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  pointDeleteText: {
    color: '#B91C1C',
    fontWeight: '600',
    fontSize: 13,
  },
  segmentRow: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#E2E8F0',
  },
  segmentTitle: {
    color: '#0F172A',
    fontSize: 14,
    fontWeight: '700',
  },
  segmentDetails: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 6,
  },
  fallbackText: {
    color: '#B45309',
    fontSize: 12,
    marginTop: 5,
  },
  transportChangeButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginTop: 12,
  },
  transportChangeText: {
    color: '#1D4ED8',
    fontSize: 13,
    fontWeight: '600',
  },
  transportHint: {
    color: '#64748B',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 10,
  },
  transportOptions: {
    gap: 8,
    marginTop: 16,
  },
  transportOption: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  transportOptionSelected: {
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB',
  },
  transportOptionText: {
    color: '#334155',
    fontSize: 14,
    fontWeight: '600',
  },
  transportOptionTextSelected: {
    color: '#1D4ED8',
  },
  sectionFooter: {
    marginBottom: 20,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 18,
    marginBottom: 20,
  },
  emptyTitle: {
    color: '#334155',
    fontSize: 15,
    fontWeight: '600',
  },
  emptyDescription: {
    color: '#64748B',
    fontSize: 14,
    lineHeight: 22,
    marginTop: 6,
  },
  savingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 16,
    marginBottom: 18,
  },
  savingText: {
    color: '#2563EB',
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  addPointButton: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 18,
  },
  addPointButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  pointsHint: {
    color: '#64748B',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 12,
  },
  listFooter: {
    paddingTop: 24,
  },
  deleteButton: {
    borderWidth: 1,
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
  },
  deleteButtonText: {
    color: '#B91C1C',
    fontSize: 15,
    fontWeight: '700',
  },
  deleteHint: {
    color: '#64748B',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 10,
  },
  confirmOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    zIndex: 10,
    elevation: 10,
  },
  confirmCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 22,
    width: '100%',
    maxWidth: 420,
  },
  confirmTitle: {
    fontSize: 21,
    fontWeight: '700',
    color: '#0F172A',
  },
  confirmMessage: {
    fontSize: 15,
    color: '#334155',
    marginTop: 12,
    lineHeight: 22,
  },
  warning: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 12,
    lineHeight: 20,
  },
  confirmButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 24,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#334155',
    fontWeight: '700',
    fontSize: 14,
  },
  confirmDeleteButton: {
    flex: 1,
    backgroundColor: '#DC2626',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmDeleteText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  disabledButton: {
    opacity: 0.45,
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    padding: 12,
    borderRadius: 10,
    marginTop: 14,
    marginBottom: 14,
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 13,
    lineHeight: 19,
  },
});
