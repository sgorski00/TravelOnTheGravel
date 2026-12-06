
import { useState } from 'react';

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import type { Trip } from '../mock-trips';
import type { PlaceSuggestion } from '../places-service';

type TripDetailsProps = {
  trip: Trip;
  onBack: () => void;
  onEdit: () => void;
  onDelete: (tripId: string) => Promise<void>;
  points: PlaceSuggestion[];
  onAddPoint: () => void;
};

function formatDate(date: string): string {
  const parts = date.slice(0, 10).split('-');

  if (parts.length !== 3) {
    return date;
  }

  const [year, month, day] = parts;

  return `${day}.${month}.${year}`;
}

export default function TripDetails({
  trip,
  onBack,
  onEdit,
  onDelete,
  points,
  onAddPoint,
}: TripDetailsProps) {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(
    null
  );

  function openDeleteConfirmation() {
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
    if (isDeleting) {
      return;
    }

    setIsDeleting(true);
    setDeleteError(null);

    try {
      await onDelete(trip.id);
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? err.message
          : 'Nie udało się usunąć podróży.'
      );

      setIsDeleting(false);
    }
  }

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top', 'bottom', 'left', 'right']}
    >
      <View style={styles.header}>
        <Pressable
          onPress={onBack}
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

          <Pressable
            style={styles.editButton}
            onPress={onEdit}
            accessibilityRole="button"
            accessibilityLabel="Edytuj podróż"
          >
            <Text style={styles.editButtonText}>
              Edytuj
            </Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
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

        <View style={styles.card}>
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

        <View style={styles.card}>
          <Text style={styles.description}>
            {trip.description?.trim()
              ? trip.description
              : 'Brak opisu dla tej podróży.'}
          </Text>
        </View>

        <Text style={styles.sectionTitle}>
          Punkty podróży
        </Text>

        <View style={styles.card}>
          {points.length === 0 ? (
            <>
              <Text style={styles.emptyTitle}>
                Brak punktów podróży
              </Text>

              <Text style={styles.emptyDescription}>
                Dodaj pierwsze odwiedzone miejsce, aby
                rozpocząć tworzenie trasy podróży.
              </Text>
            </>
          ) : (
            points.map((point, index) => (
              <View
                key={`${point.id}-${index}`}
                style={[
                  styles.pointRow,
                  index > 0 && styles.pointRowBorder,
                ]}
              >
                <View style={styles.pointNumber}>
                  <Text style={styles.pointNumberText}>
                    {index + 1}
                  </Text>
                </View>

                <View style={styles.pointText}>
                  <Text style={styles.pointName}>
                    {point.name}
                  </Text>

                  <Text style={styles.pointCountry}>
                    {point.country}
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>

        <Pressable
          style={styles.addPointButton}
          onPress={onAddPoint}
          accessibilityRole="button"
          accessibilityLabel="Dodaj punkt podróży"
        >
          <Text style={styles.addPointButtonText}>
            + Dodaj punkt podróży
          </Text>
        </Pressable>

        <Text style={styles.pointsHint}>
          Punkty są obecnie zapisywane tylko w trybie demo.
        </Text>

        <Pressable
          style={styles.deleteButton}
          onPress={openDeleteConfirmation}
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
      </ScrollView>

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

            <Text style={styles.demoWarning}>
              W trybie demonstracyjnym podróż zniknie
              z bieżącej listy. Dane demonstracyjne
              wrócą po ponownym uruchomieniu aplikacji.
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
                  isDeleting && styles.disabledButton,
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
  },
  card: {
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
  emptyTitle: {
    color: '#334155',
    fontSize: 15,
    fontWeight: '600',
  },
  emptyDescription: {
    color: '#64748B',
    fontSize: 14,
    lineHeight: 22,
    marginTop: 10,
  },
  pointRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  pointRowBorder: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    marginTop: 8,
    paddingTop: 16,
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
  pointText: {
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
  addPointButton: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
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
    marginBottom: 24,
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
  demoWarning: {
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
    opacity: 0.5,
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    padding: 12,
    borderRadius: 10,
    marginTop: 14,
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 13,
    lineHeight: 19,
  },
});
