
import { StyleSheet, Text, View } from 'react-native';

import type { Trip } from '../mock-trips';

type TripCardProps = {
  trip: Trip;
};

function formatDate(date: string): string {
  const [year, month, day] = date.split('-');

  return `${day}.${month}.${year}`;
}

export default function TripCard({ trip }: TripCardProps) {
  const dateText = trip.endDate
    ? `${formatDate(trip.startDate)} – ${formatDate(trip.endDate)}`
    : formatDate(trip.startDate);

  return (
    <View style={styles.card}>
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
    </View>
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
});
