
import { ApiHttpError } from '@/features/auth/auth-api';
import type { PlaceSuggestion } from './places-service';

export type UpdateTripPointPayload = {
  name: string;
  latitude: number;
  longitude: number;
};

export const TRIP_TRANSPORT_TYPES = [
  'CAR',
  'PLANE',
  'TRAIN',
  'OTHER',
] as const;

export type TripTransportType =
  (typeof TRIP_TRANSPORT_TYPES)[number];

export type TripSegment = {
  id: number;
  fromPointId: number;
  toPointId: number;
  transportType: TripTransportType;
  distanceMeters: number;
  isFallback: boolean;
};

function isTripSegment(value: unknown): value is TripSegment {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  return (
    'id' in value &&
    typeof value.id === 'number' &&
    'fromPointId' in value &&
    typeof value.fromPointId === 'number' &&
    'toPointId' in value &&
    typeof value.toPointId === 'number' &&
    'transportType' in value &&
    TRIP_TRANSPORT_TYPES.some(
      (type) => type === value.transportType
    ) &&
    'distanceMeters' in value &&
    typeof value.distanceMeters === 'number' &&
    'isFallback' in value &&
    typeof value.isFallback === 'boolean'
  );
}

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

function getPointPath(
  tripId: string,
  pointId?: string
): string {
  const basePath =
    `${getApiBaseUrl()}/api/trips/${encodeURIComponent(tripId)}/points`;

  return pointId
    ? `${basePath}/${encodeURIComponent(pointId)}`
    : basePath;
}

function getSegmentPath(
  tripId: string,
  segmentId?: string
): string {
  const basePath =
    `${getApiBaseUrl()}/api/trips/${encodeURIComponent(tripId)}/segments`;

  return segmentId
    ? `${basePath}/${encodeURIComponent(segmentId)}`
    : basePath;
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

function mapPoints(data: PointResponse[]): PlaceSuggestion[] {
  if (!Array.isArray(data)) {
    throw new Error('Nieprawidłowa lista punktów z API.');
  }

  return [...data]
    .sort((a, b) => a.position - b.position)
    .map(toPlaceSuggestion);
}

function validatePayload(
  payload: UpdateTripPointPayload
): void {
  if (
    !payload.name.trim() ||
    payload.name.trim().length > 255
  ) {
    throw new Error('Nieprawidłowa nazwa punktu.');
  }

  if (
    !Number.isFinite(payload.latitude) ||
    !Number.isFinite(payload.longitude) ||
    payload.latitude < -90 ||
    payload.latitude > 90 ||
    payload.longitude < -180 ||
    payload.longitude > 180
  ) {
    throw new Error('Nieprawidłowe współrzędne punktu.');
  }
}

export async function fetchTripPointsFromApi(
  accessToken: string,
  tripId: string
): Promise<PlaceSuggestion[]> {
  const response = await fetch(getPointPath(tripId), {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new ApiHttpError(response.status);
  }

  const data = (await response.json()) as PointResponse[];

  return mapPoints(data);
}

export async function fetchTripSegmentsFromApi(
  accessToken: string,
  tripId: string
): Promise<TripSegment[]> {
  const response = await fetch(getSegmentPath(tripId), {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new ApiHttpError(response.status);
  }

  const data = (await response.json()) as TripSegment[];

  if (!Array.isArray(data)) {
    throw new Error('Nieprawidłowa lista odcinków z API.');
  }

  return data;
}

export async function updateTripSegmentTransportInApi(
  accessToken: string,
  tripId: string,
  segmentId: string,
  transportType: TripTransportType
): Promise<TripSegment> {
  const response = await fetch(
    getSegmentPath(tripId, segmentId),
    {
      method: 'PATCH',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ transportType }),
    }
  );

  if (!response.ok) {
    throw new ApiHttpError(response.status);
  }

  const data: unknown = await response.json();

  if (!isTripSegment(data)) {
    throw new Error('Nieprawidłowe dane odcinka z API.');
  }

  return data;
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
    typeof longitude !== 'number'
  ) {
    throw new Error(
      'Wybrane miejsce nie ma prawidłowych współrzędnych.'
    );
  }

  const payload: UpdateTripPointPayload = {
    name: place.name.trim(),
    latitude,
    longitude,
  };

  validatePayload(payload);

  const response = await fetch(getPointPath(tripId), {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new ApiHttpError(response.status);
  }

  const data = (await response.json()) as PointResponse;

  return toPlaceSuggestion(data);
}

export async function updateTripPointInApi(
  accessToken: string,
  tripId: string,
  pointId: string,
  payload: UpdateTripPointPayload
): Promise<PlaceSuggestion> {
  const cleanPayload: UpdateTripPointPayload = {
    ...payload,
    name: payload.name.trim(),
  };

  validatePayload(cleanPayload);

  const response = await fetch(
    getPointPath(tripId, pointId),
    {
      method: 'PUT',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(cleanPayload),
    }
  );

  if (!response.ok) {
    throw new ApiHttpError(response.status);
  }

  const data = (await response.json()) as PointResponse;

  return toPlaceSuggestion(data);
}

export async function deleteTripPointInApi(
  accessToken: string,
  tripId: string,
  pointId: string
): Promise<void> {
  const response = await fetch(
    getPointPath(tripId, pointId),
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!response.ok) {
    throw new ApiHttpError(response.status);
  }
}

export async function reorderTripPointsInApi(
  accessToken: string,
  tripId: string,
  pointIds: string[]
): Promise<PlaceSuggestion[]> {
  const ids = pointIds.map((id) => Number(id));

  if (
    ids.some(
      (id) => !Number.isSafeInteger(id) || id <= 0
    ) ||
    new Set(ids).size !== ids.length
  ) {
    throw new Error(
      'Nieprawidłowa lista identyfikatorów punktów.'
    );
  }

  const response = await fetch(
    `${getPointPath(tripId)}/reorder`,
    {
      method: 'PUT',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        pointIds: ids,
      }),
    }
  );

  if (!response.ok) {
    throw new ApiHttpError(response.status);
  }

  const data = (await response.json()) as PointResponse[];

  return mapPoints(data);
}
