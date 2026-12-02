
import { mockTrips, type Trip } from './mock-trips';

const SIMULATE_ERROR = false;
const SIMULATE_EMPTY = false;

export async function fetchTripsMock(): Promise<Trip[]> {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 1000);
  });

  if (SIMULATE_ERROR) {
    throw new Error('Nie udało się pobrać podróży.');
  }

  if (SIMULATE_EMPTY) {
    return [];
  }

  return [...mockTrips].sort((a, b) =>
    b.startDate.localeCompare(a.startDate)
  );
}
