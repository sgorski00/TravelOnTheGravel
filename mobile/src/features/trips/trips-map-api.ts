import { ApiHttpError } from '@/features/auth/auth-api';

export type TripMapPointProperties = {
  kind: 'POINT';
  tripId: number;
  tripName: string;
  pointId: number;
  number: number;
  name: string;
  countryCode: string | null;
};

export type TripMapSegmentProperties = {
  kind: 'SEGMENT';
  tripId: number;
  tripName: string;
  segmentId: number;
  transportType: 'CAR' | 'PLANE' | 'TRAIN' | 'OTHER';
  distanceMeters: number;
  isFallback: boolean;
};

export type TripMapFeature = {
  type: 'Feature';
  geometry:
    | { type: 'Point'; coordinates: number[] }
    | { type: 'LineString'; coordinates: number[][] };
  properties: TripMapPointProperties | TripMapSegmentProperties;
};

export type TripMapResponse = {
  type: 'FeatureCollection';
  bbox?: number[] | null;
  features: TripMapFeature[];
};

function getApiBaseUrl(): string {
  const baseUrl = process.env.EXPO_PUBLIC_API_URL
    ?.trim()
    .replace(/\/+$/, '');

  if (!baseUrl) {
    throw new Error('Nie ustawiono adresu API.');
  }

  return baseUrl;
}

export async function fetchTripMapFromApi(
  accessToken: string,
  tripId: string
): Promise<TripMapResponse> {
  const response = await fetch(
    `${getApiBaseUrl()}/api/trips/${encodeURIComponent(tripId)}/map?detail=SIMPLIFIED`,
    {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!response.ok) {
    throw new ApiHttpError(response.status);
  }

  const data = (await response.json()) as TripMapResponse;

  if (
    data.type !== 'FeatureCollection' ||
    !Array.isArray(data.features)
  ) {
    throw new Error('Serwer zwrócił nieprawidłową mapę podróży.');
  }

  return data;
}
