
import { ApiHttpError } from '@/features/auth/auth-api';
import type { Trip } from './mock-trips';

export type CreateTripPayload = {
  name: string;
  startDate: string;
  endDate?: string | null;
  description?: string | null;
};

type TripSummaryResponse = {
  id: number;
  name: string;
  startDate: string;
  endDate: string | null;
};

type TripResponse = {
  id: number;
  name: string;
  startDate: string;
  endDate: string | null;
  description: string | null;
  createdAt: string;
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

function toTrip(data: TripResponse): Trip {
  if (
    typeof data.id !== 'number' ||
    typeof data.name !== 'string' ||
    typeof data.startDate !== 'string'
  ) {
    throw new Error(
      'Serwer zwrócił nieprawidłowe dane podróży.'
    );
  }

  return {
    id: String(data.id),
    name: data.name,
    startDate: data.startDate,
    endDate: data.endDate ?? undefined,
    description: data.description ?? undefined,
  };
}

export async function fetchTripsFromApi(
  accessToken: string
): Promise<Trip[]> {
  const response = await fetch(
    `${getApiBaseUrl()}/api/trips`,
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

  const data = (await response.json()) as TripSummaryResponse[];

  if (!Array.isArray(data)) {
    throw new Error('Nieprawidłowa odpowiedź API.');
  }

  return data
    .map(
      (trip): Trip => ({
        id: String(trip.id),
        name: trip.name,
        startDate: trip.startDate,
        endDate: trip.endDate ?? undefined,
      })
    )
    .sort((a, b) =>
      b.startDate.localeCompare(a.startDate)
    );
}

export async function fetchTripDetailsFromApi(
  accessToken: string,
  tripId: string
): Promise<Trip> {
  const response = await fetch(
    `${getApiBaseUrl()}/api/trips/${encodeURIComponent(tripId)}`,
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

  const data = (await response.json()) as TripResponse;

  return toTrip(data);
}

export async function createTripInApi(
  accessToken: string,
  payload: CreateTripPayload
): Promise<Trip> {
  const response = await fetch(
    `${getApiBaseUrl()}/api/trips`,
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(payload),
    }
  );

  if (!response.ok) {
    throw new ApiHttpError(response.status);
  }

  const data = (await response.json()) as TripResponse;

  return toTrip(data);
}

export async function updateTripInApi(
  accessToken: string,
  tripId: string,
  payload: CreateTripPayload
): Promise<Trip> {
  const response = await fetch(
    `${getApiBaseUrl()}/api/trips/${encodeURIComponent(tripId)}`,
    {
      method: 'PUT',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(payload),
    }
  );

  if (!response.ok) {
    throw new ApiHttpError(response.status);
  }

  const data = (await response.json()) as TripResponse;

  return toTrip(data);
}

export async function deleteTripInApi(
  accessToken: string,
  tripId: string
): Promise<void> {
  const response = await fetch(
    `${getApiBaseUrl()}/api/trips/${encodeURIComponent(tripId)}`,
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
