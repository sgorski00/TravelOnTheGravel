import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, {
  Marker,
  Polyline,
  type LatLng,
  type Region,
} from 'react-native-maps';

import type {
  TripMapFeature,
  TripMapResponse,
  TripMapSegmentProperties,
} from '../trips-map-api';
import { createFlightArc } from '../map-geometry';
import MapLegendLine from './MapLegendLine';

type TripMapProps = {
  map: TripMapResponse | null;
};

const transportColors: Record<
  TripMapSegmentProperties['transportType'],
  string
> = {
  CAR: '#2563EB',
  PLANE: '#FACC15',
  TRAIN: '#059669',
  OTHER: '#EA580C',
};

function transportLabel(type: TripMapSegmentProperties['transportType']): string {
  switch (type) {
    case 'CAR':
      return 'Samochód';
    case 'PLANE':
      return 'Samolot';
    case 'TRAIN':
      return 'Pociąg';
    default:
      return 'Inny';
  }
}

function formatDistance(distanceMeters: number): string {
  if (distanceMeters >= 1000) {
    return `${(distanceMeters / 1000).toFixed(
      distanceMeters >= 10000 ? 0 : 1
    )} km`;
  }

  return `${distanceMeters} m`;
}

export default function TripMap({ map }: TripMapProps) {
  const mapRef = useRef<MapView>(null);
  const [selectedFeature, setSelectedFeature] =
    useState<TripMapFeature | null>(null);

  const pointFeatures = useMemo(
    () =>
      map?.features.filter(
        (feature) => feature.properties.kind === 'POINT'
      ) ?? [],
    [map]
  );

  const segmentFeatures = useMemo(
    () =>
      map?.features.filter(
        (feature) => feature.properties.kind === 'SEGMENT'
      ) ?? [],
    [map]
  );

  const coordinates = useMemo<LatLng[]>(
    () =>
      map?.features.flatMap((feature) => {
        if (feature.geometry.type === 'Point') {
          const [longitude, latitude] = feature.geometry.coordinates;
          return [{ latitude, longitude }];
        }

        const routePaths =
          feature.properties.kind === 'SEGMENT' &&
          feature.properties.transportType === 'PLANE'
            ? createFlightArc(feature.geometry.coordinates)
            : [feature.geometry.coordinates];

        return routePaths.flatMap((path) =>
          path.map(([longitude, latitude]) => ({
            latitude,
            longitude,
          }))
        );
      }) ?? [],
    [map]
  );

  useEffect(() => {
    if (!mapRef.current || coordinates.length === 0) {
      return;
    }

    const timeout = setTimeout(() => {
      setSelectedFeature(null);
      mapRef.current?.fitToCoordinates(coordinates, {
        edgePadding: {
          top: 60,
          right: 60,
          bottom: 60,
          left: 60,
        },
        animated: true,
      });
    }, 100);

    return () => clearTimeout(timeout);
  }, [map, coordinates]);

  if (!map || coordinates.length === 0) {
    return (
      <View style={styles.emptyMap}>
        <Text style={styles.emptyTitle}>Mapa nie jest dostępna</Text>
        <Text style={styles.emptyDescription}>
          Dodaj punkty podróży, aby wyświetlić trasę.
        </Text>
      </View>
    );
  }

  const first = coordinates[0];
  const initialRegion: Region = {
    latitude: first.latitude,
    longitude: first.longitude,
    latitudeDelta: 0.08,
    longitudeDelta: 0.08,
  };

  return (
    <View style={styles.wrapper}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={initialRegion}
        scrollEnabled
        zoomEnabled
        mapType="standard"
      >
        {segmentFeatures.map((feature) => {
          if (feature.geometry.type !== 'LineString') {
            return null;
          }

          const properties =
            feature.properties as TripMapSegmentProperties;
          const routePaths =
            properties.transportType === 'PLANE'
              ? createFlightArc(feature.geometry.coordinates)
              : [feature.geometry.coordinates];

          return routePaths.map((path, pathIndex) => (
            <Polyline
              key={`segment-${properties.segmentId}-${pathIndex}`}
              coordinates={path.map(
                ([longitude, latitude]) => ({
                  latitude,
                  longitude,
                })
              )}
              strokeColor={
                properties.isFallback
                  ? '#94A3B8'
                  : transportColors[properties.transportType]
              }
              strokeWidth={properties.isFallback ? 3 : 5}
              lineDashPattern={
                properties.isFallback ||
                properties.transportType !== 'CAR'
                  ? [8, 7]
                  : undefined
              }
              tappable
              onPress={() => setSelectedFeature(feature)}
            />
          ));
        })}

        {pointFeatures.map((feature) => {
          if (feature.geometry.type !== 'Point') {
            return null;
          }

          const [longitude, latitude] =
            feature.geometry.coordinates;

          if (feature.properties.kind !== 'POINT') {
            return null;
          }

          return (
            <Marker
              key={`point-${feature.properties.pointId}`}
              coordinate={{ latitude, longitude }}
              title={`${feature.properties.number}. ${feature.properties.name}`}
              description={
                feature.properties.countryCode ?? undefined
              }
              onPress={() => setSelectedFeature(feature)}
            >
              <View style={styles.marker}>
                <Text style={styles.markerText}>
                  {feature.properties.number}
                </Text>
              </View>
            </Marker>
          );
        })}
      </MapView>

      <View style={styles.legend}>
        {(
          ['CAR', 'PLANE', 'TRAIN', 'OTHER'] as const
        ).map((type) => (
          <View key={type} style={styles.legendItem}>
            <MapLegendLine
              color={transportColors[type]}
              dashed={type !== 'CAR'}
            />
            <Text style={styles.legendText}>
              {transportLabel(type)}
            </Text>
          </View>
        ))}
        {segmentFeatures.some(
          (feature) =>
            feature.properties.kind === 'SEGMENT' &&
            feature.properties.isFallback
        ) && (
          <View style={styles.legendItem}>
            <MapLegendLine color="#94A3B8" dashed />
            <Text style={styles.fallbackText}>
              Brak dokładnej trasy
            </Text>
          </View>
        )}
      </View>

      {selectedFeature && (
        <Pressable
          style={styles.detailCard}
          onPress={() => setSelectedFeature(null)}
          accessibilityRole="button"
          accessibilityLabel="Zamknij szczegóły mapy"
        >
          {selectedFeature.properties.kind === 'POINT' ? (
            <>
              <Text style={styles.detailTitle}>
                {selectedFeature.properties.number}.{' '}
                {selectedFeature.properties.name}
              </Text>
              <Text style={styles.detailText}>
                {selectedFeature.properties.countryCode ??
                  'Nieznany kraj'}
              </Text>
            </>
          ) : (
            <>
              <Text style={styles.detailTitle}>
                Odcinek{' '}
                {transportLabel(
                  selectedFeature.properties.transportType
                )}
              </Text>
              <Text style={styles.detailText}>
                {formatDistance(
                  selectedFeature.properties.distanceMeters
                )}
                {selectedFeature.properties.isFallback
                  ? ' · Linia zastępcza'
                  : ''}
              </Text>
            </>
          )}
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    height: 360,
    overflow: 'hidden',
    borderRadius: 16,
    backgroundColor: '#E2E8F0',
  },
  map: {
    flex: 1,
  },
  marker: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1D4ED8',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  markerText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  legend: {
    position: 'absolute',
    left: 8,
    top: 8,
    maxWidth: 150,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 6,
    backgroundColor: 'rgba(255,255,255,0.94)',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 2,
  },
  legendText: {
    color: '#334155',
    fontSize: 11,
  },
  fallbackText: {
    color: '#64748B',
    fontSize: 10,
  },
  detailCard: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 10,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: 'rgba(255,255,255,0.96)',
  },
  detailTitle: {
    color: '#0F172A',
    fontSize: 14,
    fontWeight: '800',
  },
  detailText: {
    marginTop: 2,
    color: '#475569',
    fontSize: 12,
  },
  emptyMap: {
    height: 180,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
  },
  emptyTitle: {
    color: '#334155',
    fontSize: 15,
    fontWeight: '700',
  },
  emptyDescription: {
    marginTop: 4,
    color: '#64748B',
    fontSize: 12,
  },
});
