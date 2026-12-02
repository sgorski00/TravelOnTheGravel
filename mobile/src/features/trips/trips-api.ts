
import { API_URL } from '@/lib/api';
import type { Trip } from './mock-trips';

// Format odpowiedzi z backendu Spring Boot
type TripSummaryResponse = {
  id: number;
  name: string;
  startDate: string;
  endDate: string | null;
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
    throw new Error('Sesja wygasła lub użytkownik nie jest zalogowany.');
  }

  if (!response.ok) {
    throw new Error(`Nie udało się pobrać podróży. HTTP ${response.status}`);
  }

  const data = (await response.json()) as TripSummaryResponse[];

  return data
    .map((trip): Trip => ({
      id: String(trip.id),
      name: trip.name,
      startDate: trip.startDate,
      endDate: trip.endDate ?? undefined,
    }))
    .sort((a, b) => b.startDate.localeCompare(a.startDate));
}
