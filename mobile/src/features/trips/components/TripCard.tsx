
import { Pressable, StyleSheet, Text } from 'react-native';

import type { Trip } from '../mock-trips';

type TripCardProps = {
  trip: Trip;
  onPress: () => void;
};

function formatDate(date: string): string {
  const [year, month, day] = date.slice(0, 10).split('-');

  return `${day}.${month}.${year}`;
}

export default function TripCard({
  trip,
  onPress,
}: TripCardProps) {
  const dateText = trip.endDate
    ? `${formatDate(trip.startDate)} – ${formatDate(trip.endDate)}`
    : formatDate(trip.startDate);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Zobacz szczegóły podróży ${trip.name}`}
      style={({ pressed }) => [
        styles.card,
        pressed && styles.cardPressed,
      ]}
    >
      <Text style={styles.tripName}>
        {trip.name}
      </Text>

      <Text style={styles.tripDate}>
        📅 {dateText}
      </Text>

      {trip.description ? (
        <Text style={styles.tripDescription}>
          {trip.description}
        </Text>
      ) : null}

      <Text style={styles.detailsLink}>
        Zobacz szczegóły ›
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
  },
  cardPressed: {
    backgroundColor: '#EFF6FF',
  },
  tripName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0F172A',
  },
  tripDate: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 10,
  },
  tripDescription: {
    fontSize: 14,
    color: '#475569',
    marginTop: 12,
    lineHeight: 21,
  },
  detailsLink: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2563EB',
    marginTop: 16,
  },
});
