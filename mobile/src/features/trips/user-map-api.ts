import { ApiHttpError } from '@/features/auth/auth-api';

export type UserMapPointProperties = {
  kind: 'POINT';
  tripId: number;
  tripName: string;
  pointId: number;
  number: number;
  name: string;
  countryCode: string | null;
};

export type UserMapSegmentProperties = {
  kind: 'SEGMENT';
  tripId: number;
  tripName: string;
  segmentId: number;
  transportType: 'CAR' | 'PLANE' | 'TRAIN' | 'OTHER';
  distanceMeters: number;
  isFallback: boolean;
};

type UserMapPointFeature = {
  type: 'Feature';
  geometry: {
    type: 'Point';
    coordinates: [number, number];
  };
  properties: UserMapPointProperties;
};

type UserMapSegmentFeature = {
  type: 'Feature';
  geometry: {
    type: 'LineString';
    coordinates: [number, number][];
  };
  properties: UserMapSegmentProperties;
};

export type UserMapFeature =
  | UserMapPointFeature
  | UserMapSegmentFeature;

export type UserMapResponse = {
  type: 'FeatureCollection';
  bbox: [number, number, number, number] | null;
  features: UserMapFeature[];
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

function isCoordinate(value: unknown): value is [number, number] {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    typeof value[0] === 'number' &&
    Number.isFinite(value[0]) &&
    value[0] >= -180 &&
    value[0] <= 180 &&
    typeof value[1] === 'number' &&
    Number.isFinite(value[1]) &&
    value[1] >= -90 &&
    value[1] <= 90
  );
}

function isMapFeature(value: unknown): value is UserMapFeature {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('type' in value) ||
    value.type !== 'Feature' ||
    !('geometry' in value) ||
    typeof value.geometry !== 'object' ||
    value.geometry === null ||
    !('properties' in value) ||
    typeof value.properties !== 'object' ||
    value.properties === null
  ) {
    return false;
  }

  const geometry = value.geometry as Record<string, unknown>;
  const properties = value.properties as Record<string, unknown>;

  if (
    typeof properties['tripId'] !== 'number' ||
    typeof properties['tripName'] !== 'string'
  ) {
    return false;
  }

  if (
    properties['kind'] === 'POINT' &&
    geometry['type'] === 'Point' &&
    typeof properties['pointId'] === 'number' &&
    typeof properties['number'] === 'number' &&
    typeof properties['name'] === 'string' &&
    (typeof properties['countryCode'] === 'string' ||
      properties['countryCode'] === null)
  ) {
    return isCoordinate(geometry['coordinates']);
  }

  return (
    properties['kind'] === 'SEGMENT' &&
    geometry['type'] === 'LineString' &&
    Array.isArray(geometry['coordinates']) &&
    geometry['coordinates'].length >= 2 &&
    geometry['coordinates'].every(isCoordinate) &&
    typeof properties['segmentId'] === 'number' &&
    (properties['transportType'] === 'CAR' ||
      properties['transportType'] === 'PLANE' ||
      properties['transportType'] === 'TRAIN' ||
      properties['transportType'] === 'OTHER') &&
    typeof properties['distanceMeters'] === 'number' &&
    Number.isFinite(properties['distanceMeters']) &&
    typeof properties['isFallback'] === 'boolean'
  );
}

export async function fetchUserMapFromApi(
  accessToken: string
): Promise<UserMapResponse> {
  const fetchResponse = await fetch(
    `${getApiBaseUrl()}/api/users/me/map?detail=SIMPLIFIED`,
    {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!fetchResponse.ok) {
    throw new ApiHttpError(fetchResponse.status);
  }

  const data: unknown = await fetchResponse.json();

  if (typeof data !== 'object' || data === null) {
    throw new Error('Serwer zwrócił nieprawidłową mapę podróży.');
  }

  const responseData = data as Record<string, unknown>;
  const rawFeatures = responseData['features'];

  if (
    responseData['type'] !== 'FeatureCollection' ||
    !Array.isArray(rawFeatures)
  ) {
    throw new Error('Serwer zwrócił nieprawidłową mapę podróży.');
  }

  const features = rawFeatures.filter(isMapFeature);

  if (features.length !== rawFeatures.length) {
    throw new Error('Serwer zwrócił nieprawidłową mapę podróży.');
  }

  const rawBbox = responseData['bbox'];
  let bbox: UserMapResponse['bbox'] = null;

  if (rawBbox !== undefined && rawBbox !== null) {
    if (
      !Array.isArray(rawBbox) ||
      rawBbox.length !== 4 ||
      !rawBbox.every(
        (coordinate) =>
          typeof coordinate === 'number' &&
          Number.isFinite(coordinate)
      )
    ) {
      throw new Error('Serwer zwrócił nieprawidłową mapę podróży.');
    }

    bbox = [rawBbox[0], rawBbox[1], rawBbox[2], rawBbox[3]];
  }

  return {
    type: 'FeatureCollection',
    bbox,
    features,
  };
}

export async function fetchVisitedCountryCodesFromApi(
  accessToken: string
): Promise<string[]> {
  const response = await fetch(
    `${getApiBaseUrl()}/api/users/me/countries`,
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

  const data: unknown = await response.json();

  if (
    typeof data !== 'object' ||
    data === null ||
    !('countryCodes' in data) ||
    !Array.isArray(data.countryCodes) ||
    !data.countryCodes.every(
      (code) => typeof code === 'string'
    )
  ) {
    throw new Error(
      'Serwer zwrócił nieprawidłową listę odwiedzonych państw.'
    );
  }

  return [...new Set(
    data.countryCodes.map((code) => code.toUpperCase())
  )].sort();
}
