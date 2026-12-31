import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useFocusEffect } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import MapView, {
  Marker,
  Polygon,
  Polyline,
  type LatLng,
  type Region,
} from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getApiErrorMessage } from '@/lib/api-errors';
import { useAuth } from '@/features/auth/auth-context';
import {
  fetchUserMapFromApi,
  fetchVisitedCountryCodesFromApi,
  type UserMapResponse,
  type UserMapSegmentProperties,
} from '@/features/trips/user-map-api';
import MapLegendLine from '@/features/trips/components/MapLegendLine';
import { createFlightArc } from '@/features/trips/map-geometry';
import countriesGeoJson from '@/assets/data/countries-50m.json';

type CountryGeometry =
  | {
      type: 'Polygon';
      coordinates: number[][][];
    }
  | {
      type: 'MultiPolygon';
      coordinates: number[][][][];
    };

type CountryBoundary = {
  properties: {
    countryCode: string;
    name: string;
  };
  geometry: CountryGeometry;
};

const countryFeatures =
  countriesGeoJson.features as CountryBoundary[];

const transportColors: Record<
  UserMapSegmentProperties['transportType'],
  string
> = {
  CAR: '#2563EB',
  PLANE: '#FACC15',
  TRAIN: '#059669',
  OTHER: '#EA580C',
};

const countryNames = new Map(
  countryFeatures.map((feature) => [
    feature.properties.countryCode,
    feature.properties.name,
  ])
);

function transportLabel(
  transportType: UserMapSegmentProperties['transportType']
): string {
  switch (transportType) {
    case 'CAR':
      return 'Samochód';
    case 'PLANE':
      return 'Samolot';
    case 'TRAIN':
      return 'Pociąg';
    default:
      return 'Inny transport';
  }
}

function polygonCoordinates(
  geometry: CountryGeometry
): number[][][][] {
  return geometry.type === 'Polygon'
    ? [geometry.coordinates]
    : geometry.coordinates;
}

function toLatLng([longitude, latitude]: number[]): LatLng {
  return { latitude, longitude };
}

export default function MapScreen() {
  const { accessToken } = useAuth();
  const mapRef = useRef<MapView>(null);
  const requestIdRef = useRef(0);

  const [mapData, setMapData] =
    useState<UserMapResponse | null>(null);
  const [visitedCountryCodes, setVisitedCountryCodes] =
    useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isMapReady, setIsMapReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMapData = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    try {
      if (!accessToken) {
        throw new Error('Brak aktywnej sesji.');
      }

      const [map, countryCodes] = await Promise.all([
        fetchUserMapFromApi(accessToken),
        fetchVisitedCountryCodesFromApi(accessToken),
      ]);

      if (requestId !== requestIdRef.current) {
        return;
      }

      setMapData(map);
      setVisitedCountryCodes(countryCodes);
      setError(null);
    } catch (loadError) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      setError(getApiErrorMessage(loadError));
    } finally {
      if (requestId === requestIdRef.current) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [accessToken]);

  useFocusEffect(
    useCallback(() => {
      void loadMapData();

      return () => {
        requestIdRef.current += 1;
      };
    }, [loadMapData])
  );

  const routeCoordinates = useMemo<LatLng[]>(
    () =>
      mapData?.features.flatMap((feature) => {
        if (feature.geometry.type === 'Point') {
          return [toLatLng(feature.geometry.coordinates)];
        }

        if (feature.geometry.type === 'LineString') {
          const routePaths =
            feature.properties.kind === 'SEGMENT' &&
            feature.properties.transportType === 'PLANE'
              ? createFlightArc(feature.geometry.coordinates)
              : [feature.geometry.coordinates];

          return routePaths.flat().map(toLatLng);
        }

        return [];
      }) ?? [],
    [mapData]
  );

  const visitedCountrySet = useMemo(
    () => new Set(visitedCountryCodes),
    [visitedCountryCodes]
  );

  const visitedBoundaries = useMemo(
    () =>
      countryFeatures.filter((feature) =>
        visitedCountrySet.has(feature.properties.countryCode)
      ),
    [visitedCountrySet]
  );

  const countryList = useMemo(
    () =>
      visitedCountryCodes.map((countryCode) => ({
        countryCode,
        name: countryNames.get(countryCode) ?? countryCode,
      })).sort((a, b) => a.name.localeCompare(b.name, 'pl')),
    [visitedCountryCodes]
  );

  const distinctRouteCoordinates = useMemo(
    () =>
      [
        ...new Map(
          routeCoordinates.map((coordinate) => [
            `${coordinate.latitude},${coordinate.longitude}`,
            coordinate,
          ])
        ).values(),
      ],
    [routeCoordinates]
  );

  const initialRegion: Region = useMemo(() => {
    if (mapData?.bbox) {
      const [minLongitude, minLatitude, maxLongitude, maxLatitude] =
        mapData.bbox;
      return {
        latitude: (minLatitude + maxLatitude) / 2,
        longitude: (minLongitude + maxLongitude) / 2,
        latitudeDelta: Math.max(maxLatitude - minLatitude, 0.08) * 1.4,
        longitudeDelta: Math.max(maxLongitude - minLongitude, 0.08) * 1.4,
      };
    }

    return {
      latitude: 20,
      longitude: 0,
      latitudeDelta: 120,
      longitudeDelta: 220,
    };
  }, [mapData]);

  useEffect(() => {
    if (!isMapReady || distinctRouteCoordinates.length === 0) {
      return;
    }

    if (distinctRouteCoordinates.length === 1) {
      const [coordinate] = distinctRouteCoordinates;
      mapRef.current?.animateToRegion(
        {
          ...coordinate,
          latitudeDelta: 1,
          longitudeDelta: 1,
        },
        350
      );
      return;
    }

    mapRef.current?.fitToCoordinates(distinctRouteCoordinates, {
      edgePadding: {
        top: 48,
        right: 48,
        bottom: 48,
        left: 48,
      },
      animated: true,
    });
  }, [isMapReady, distinctRouteCoordinates]);

  async function handleRefresh() {
    setIsRefreshing(true);
    await loadMapData();
  }

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top', 'left', 'right']}
    >
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={initialRegion}
        onMapReady={() => setIsMapReady(true)}
        scrollEnabled
        zoomEnabled
      >
        {visitedBoundaries.flatMap((country) =>
          polygonCoordinates(country.geometry).map(
            (rings, polygonIndex) => (
              <Polygon
                key={`${country.properties.countryCode}-${polygonIndex}`}
                coordinates={rings[0].map(toLatLng)}
                holes={rings.slice(1).map((ring) =>
                  ring.map(toLatLng)
                )}
                fillColor="rgba(37, 99, 235, 0.2)"
                strokeColor="#2563EB"
                strokeWidth={1.2}
                zIndex={1}
              />
            )
          )
        )}

        {mapData?.features.map((feature) => {
          if (
            feature.properties.kind !== 'SEGMENT' ||
            feature.geometry.type !== 'LineString'
          ) {
            return null;
          }

          const properties = feature.properties;
          const routePaths =
            properties.transportType === 'PLANE'
              ? createFlightArc(feature.geometry.coordinates)
              : [feature.geometry.coordinates];

          return routePaths.map((path, pathIndex) => (
            <Polyline
              key={`segment-${properties.segmentId}-${pathIndex}`}
              coordinates={path.map(toLatLng)}
              strokeColor={
                properties.isFallback
                  ? '#94A3B8'
                  : transportColors[properties.transportType]
              }
              strokeWidth={properties.isFallback ? 3 : 4}
              lineDashPattern={
                properties.isFallback ||
                properties.transportType !== 'CAR'
                  ? [8, 7]
                  : undefined
              }
              zIndex={2}
            />
          ));
        })}

        {mapData?.features.map((feature) => {
          if (
            feature.properties.kind !== 'POINT' ||
            feature.geometry.type !== 'Point'
          ) {
            return null;
          }

          const properties = feature.properties;

          return (
            <Marker
              key={`point-${properties.pointId}`}
              coordinate={toLatLng(feature.geometry.coordinates)}
              title={`${properties.number}. ${properties.name}`}
              description={[
                properties.tripName,
                properties.countryCode,
              ]
                .filter(Boolean)
                .join(' · ')}
              zIndex={3}
            />
          );
        })}
      </MapView>

      <View style={styles.legend}>
        {(
          ['CAR', 'PLANE', 'TRAIN', 'OTHER'] as const
        ).map((transportType) => (
          <View
            key={transportType}
            style={styles.legendItem}
          >
            <MapLegendLine
              color={transportColors[transportType]}
              dashed={transportType !== 'CAR'}
            />
            <Text style={styles.legendText}>
              {transportLabel(transportType)}
            </Text>
          </View>
        ))}
        {mapData?.features.some(
          (feature) =>
            feature.properties.kind === 'SEGMENT' &&
            feature.properties.isFallback
        ) && (
          <View style={styles.legendItem}>
            <MapLegendLine color="#94A3B8" dashed />
            <Text style={styles.legendText}>
              Trasa przybliżona
            </Text>
          </View>
        )}
      </View>

      <View style={styles.countryPanel}>
        <View style={styles.panelHeader}>
          <Text style={styles.panelTitle}>
            Odwiedzone państwa
          </Text>
          <Text style={styles.countryCount}>
            {visitedCountryCodes.length}
          </Text>
        </View>

        {isLoading && !mapData ? (
          <View style={styles.loading}>
            <ActivityIndicator color="#2563EB" />
            <Text style={styles.secondaryText}>
              Pobieranie mapy podróży...
            </Text>
          </View>
        ) : error ? (
          <View style={styles.errorPanel}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable
              style={styles.retryButton}
              onPress={() => void handleRefresh()}
              accessibilityRole="button"
            >
              <Text style={styles.retryText}>
                Spróbuj ponownie
              </Text>
            </Pressable>
          </View>
        ) : countryList.length === 0 ? (
          <Text style={styles.secondaryText}>
            Dodaj punkty podróży, aby zobaczyć odwiedzone państwa.
          </Text>
        ) : (
          <ScrollView
            contentContainerStyle={styles.countryList}
            showsVerticalScrollIndicator
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={() => void handleRefresh()}
                tintColor="#2563EB"
              />
            }
          >
            {countryList.map(({ countryCode, name }) => (
              <View
                key={countryCode}
                style={styles.countryRow}
              >
                <View style={styles.visitedIndicator} />
                <Text style={styles.countryName}>
                  {name}
                </Text>
              </View>
            ))}
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  map: {
    flex: 1,
  },
  legend: {
    position: 'absolute',
    top: 12,
    left: 12,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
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
  countryPanel: {
    height: 220,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
    backgroundColor: '#FFFFFF',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#CBD5E1',
  },
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 9,
  },
  panelTitle: {
    flex: 1,
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '800',
  },
  countryCount: {
    minWidth: 26,
    overflow: 'hidden',
    borderRadius: 13,
    paddingHorizontal: 8,
    paddingVertical: 3,
    color: '#1D4ED8',
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '800',
    backgroundColor: '#DBEAFE',
  },
  countryList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingBottom: 8,
  },
  countryRow: {
    width: '50%',
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 8,
  },
  visitedIndicator: {
    width: 9,
    height: 9,
    borderRadius: 5,
    marginRight: 8,
    backgroundColor: '#2563EB',
  },
  countryName: {
    flexShrink: 1,
    color: '#334155',
    fontSize: 13,
  },
  loading: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryText: {
    color: '#64748B',
    fontSize: 13,
  },
  errorPanel: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  errorText: {
    color: '#B91C1C',
    textAlign: 'center',
    fontSize: 12,
  },
  retryButton: {
    marginTop: 8,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: '#2563EB',
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});
