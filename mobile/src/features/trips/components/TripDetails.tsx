
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import type { Trip } from '../mock-trips';

type TripDetailsProps = {
  trip: Trip;
  onBack: () => void;
  onEdit: () => void;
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
}: TripDetailsProps) {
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
          <Text style={styles.emptyTitle}>
            Punkty podróży
          </Text>

          <Text style={styles.emptyDescription}>
            Lista odwiedzonych miejsc i odcinków
            zostanie dodana po integracji
            z odpowiednimi danymi.
          </Text>
        </View>
      </ScrollView>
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
});
