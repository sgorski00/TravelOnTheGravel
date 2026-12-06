
import { ApiHttpError } from '@/features/auth/auth-api';

export type StatisticsData = {
  tripCount: number;
  countryCount: number;
  countries: string[];
  totalDistanceMeters: number;
  distanceByTransport: Record<string, number>;
  placeCount: number;
};

type StatisticsYearsResponse = {
  years: number[];
};

function getApiUrl(path: string): string {
  const baseUrl = process.env.EXPO_PUBLIC_API_URL
    ?.trim()
    .replace(/\/+$/, '');

  if (!baseUrl) {
    throw new Error('Nie ustawiono adresu API.');
  }

  return `${baseUrl}${path}`;
}

async function getJson(
  accessToken: string,
  path: string
): Promise<unknown> {
  const response = await fetch(getApiUrl(path), {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new ApiHttpError(response.status);
  }

  return response.json();
}

export async function fetchStatisticsYears(
  accessToken: string
): Promise<number[]> {
  const data = (await getJson(
    accessToken,
    '/api/users/me/stats/years'
  )) as StatisticsYearsResponse;

  if (
    !data ||
    !Array.isArray(data.years) ||
    !data.years.every(
      (year) => Number.isSafeInteger(year)
    )
  ) {
    throw new Error(
      'Nieprawidłowa lista lat z API.'
    );
  }

  return [...new Set(data.years)].sort(
    (a, b) => b - a
  );
}

export async function fetchStatistics(
  accessToken: string,
  year: number | null
): Promise<StatisticsData> {
  const path =
    year === null
      ? '/api/users/me/stats'
      : `/api/users/me/stats?year=${year}`;

  const data = (await getJson(
    accessToken,
    path
  )) as StatisticsData;

  if (
    !data ||
    typeof data.tripCount !== 'number' ||
    typeof data.countryCount !== 'number' ||
    typeof data.totalDistanceMeters !== 'number' ||
    typeof data.placeCount !== 'number' ||
    !Array.isArray(data.countries) ||
    !data.countries.every(
      (country) => typeof country === 'string'
    ) ||
    !data.distanceByTransport ||
    typeof data.distanceByTransport !== 'object' ||
    Array.isArray(data.distanceByTransport)
  ) {
    throw new Error(
      'Nieprawidłowe dane statystyk z API.'
    );
  }

  return data;
}
