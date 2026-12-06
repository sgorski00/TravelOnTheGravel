
import { ApiHttpError } from '@/features/auth/auth-api';
import type { PlaceSuggestion } from './places-service';

type PointResponse = {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  countryCode?: string | null;
  position: number;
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

function toPlaceSuggestion(
  point: PointResponse
): PlaceSuggestion {
  if (
    typeof point.id !== 'number' ||
    typeof point.name !== 'string' ||
    typeof point.latitude !== 'number' ||
    typeof point.longitude !== 'number'
  ) {
    throw new Error('Nieprawidłowe dane punktu z API.');
  }

  return {
    id: String(point.id),
    name: point.name,
    country: point.countryCode || 'Nieznany kraj',
    latitude: point.latitude,
    longitude: point.longitude,
    lat: point.latitude,
    lon: point.longitude,
    position: point.position,
  } as PlaceSuggestion;
}

export async function fetchTripPointsFromApi(
  accessToken: string,
  tripId: string
): Promise<PlaceSuggestion[]> {
  const response = await fetch(
    `${getApiBaseUrl()}/api/trips/${encodeURIComponent(tripId)}/points`,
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

  const data = (await response.json()) as PointResponse[];

  if (!Array.isArray(data)) {
    throw new Error('Nieprawidłowa lista punktów z API.');
  }

  return [...data]
    .sort((a, b) => a.position - b.position)
    .map(toPlaceSuggestion);
}

export async function addTripPointInApi(
  accessToken: string,
  tripId: string,
  place: PlaceSuggestion
): Promise<PlaceSuggestion> {
  const coordinates = place as unknown as Record<
    string,
    unknown
  >;

  const latitude =
    coordinates.latitude ?? coordinates.lat;

  const longitude =
    coordinates.longitude ?? coordinates.lon;

  if (
    typeof latitude !== 'number' ||
    typeof longitude !== 'number' ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new Error(
      'Wybrane miejsce nie ma prawidłowych współrzędnych.'
    );
  }

  const name = place.name.trim();

  if (!name || name.length > 255) {
    throw new Error('Nieprawidłowa nazwa miejsca.');
  }

  const response = await fetch(
    `${getApiBaseUrl()}/api/trips/${encodeURIComponent(tripId)}/points`,
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        name,
        latitude,
        longitude,
      }),
    }
  );

  if (!response.ok) {
    throw new ApiHttpError(response.status);
  }

  const data = (await response.json()) as PointResponse;

  return toPlaceSuggestion(data);
}
