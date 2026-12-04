
import { API_URL } from '@/lib/api';
import type { Trip } from './mock-trips';

type TripSummaryResponse = {
  id: number;
  name: string;
  startDate: string;
  endDate: string | null;
};

export type CreateTripPayload = {
  name: string;
  startDate: string;
  endDate: string | null;
  description: string | null;
};

type TripResponse = TripSummaryResponse & {
  description: string | null;
  createdAt: string;
};

type ApiErrorResponse = {
  message?: string;
  fieldErrors?: {
    field: string;
    message: string;
  }[];
};

export async function fetchTripsFromApi(
  accessToken: string
): Promise<Trip[]> {
  if (!accessToken) {
    throw new Error('Brak tokena użytkownika.');
  }

  const response = await fetch(`${API_URL}/api/trips`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (response.status === 401) {
    throw new Error(
      'Sesja wygasła lub użytkownik nie jest zalogowany.'
    );
  }

  if (!response.ok) {
    throw new Error(
      `Nie udało się pobrać podróży. HTTP ${response.status}`
    );
  }

  const data = (await response.json()) as TripSummaryResponse[];

  return data
    .map(
      (trip): Trip => ({
        id: String(trip.id),
        name: trip.name,
        startDate: trip.startDate,
        endDate: trip.endDate ?? undefined,
      })
    )
    .sort((a, b) => b.startDate.localeCompare(a.startDate));
}

export async function createTripFromApi(
  accessToken: string,
  payload: CreateTripPayload
): Promise<Trip> {
  if (!accessToken) {
    throw new Error('Zaloguj się, aby zapisać podróż.');
  }

  let response: Response;

  try {
    response = await fetch(`${API_URL}/api/trips`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error(
      'Nie można połączyć się z serwerem. Sprawdź połączenie z API.'
    );
  }

  if (response.status === 401) {
    throw new Error(
      'Sesja wygasła. Zaloguj się ponownie.'
    );
  }

  if (response.status === 403) {
    throw new Error(
      'Nie masz uprawnień do utworzenia podróży.'
    );
  }

  if (!response.ok) {
    let details: ApiErrorResponse | null = null;

    try {
      details = (await response.json()) as ApiErrorResponse;
    } catch {
    }

    const fieldMessages = details?.fieldErrors
      ?.map((item) => item.message)
      .filter(Boolean)
      .join(' ');

    throw new Error(
      fieldMessages ||
        details?.message ||
        `Nie udało się zapisać podróży. HTTP ${response.status}`
    );
  }

  const created = (await response.json()) as TripResponse;

  return {
    id: String(created.id),
    name: created.name,
    startDate: created.startDate,
    endDate: created.endDate ?? undefined,
    description: created.description ?? undefined,
  };
}
