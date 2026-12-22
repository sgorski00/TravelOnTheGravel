import { StyleSheet, Text, View } from 'react-native';

import type { TripMapResponse } from '../trips-map-api';

type TripMapProps = {
  map: TripMapResponse | null;
};

export default function TripMap({ map }: TripMapProps) {
  return (
    <View style={styles.placeholder}>
      <Text style={styles.title}>Mapa podróży</Text>
      <Text style={styles.description}>
        Interaktywna mapa jest dostępna w aplikacji mobilnej na Androidzie i iOS.
      </Text>
      {map && (
        <Text style={styles.count}>
          Punktów: {map.features.filter((feature) => feature.properties.kind === 'POINT').length}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    minHeight: 180,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#F1F5F9',
  },
  title: {
    color: '#334155',
    fontSize: 15,
    fontWeight: '700',
  },
  description: {
    marginTop: 6,
    color: '#64748B',
    fontSize: 12,
    textAlign: 'center',
  },
  count: {
    marginTop: 8,
    color: '#475569',
    fontSize: 12,
  },
});
