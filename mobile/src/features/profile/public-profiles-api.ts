
import { ApiHttpError } from '@/features/auth/auth-api';

export type PublicUser = {
  id: number;
  username: string;
};

export type PublicTrip = {
  id: number;
  name: string;
  startDate: string;
  endDate?: string | null;
};

export type PublicProfile = PublicUser & {
  trips: PublicTrip[];
};

export type PublicUsersPage = {
  content: PublicUser[];
  page: {
    number: number;
    size: number;
    totalElements: number;
    totalPages: number;
  };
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

async function getFromApi(
  accessToken: string,
  path: string
): Promise<unknown> {
  const response = await fetch(
    `${getApiBaseUrl()}${path}`,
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

  return response.json();
}

function isPublicUser(value: unknown): value is PublicUser {
  if (
    !value ||
    typeof value !== 'object'
  ) {
    return false;
  }

  const user = value as Record<string, unknown>;

  return (
    Number.isSafeInteger(user.id) &&
    Number(user.id) > 0 &&
    typeof user.username === 'string'
  );
}

export async function searchPublicProfiles(
  accessToken: string,
  query: string,
  page = 0
): Promise<PublicUsersPage> {
  const cleanQuery = query.trim();

  if (cleanQuery.length < 2) {
    throw new Error(
      'Wpisz co najmniej 2 znaki nazwy użytkownika.'
    );
  }

  if (!Number.isSafeInteger(page) || page < 0) {
    throw new Error('Nieprawidłowy numer strony.');
  }

  const path =
    `/api/users/search?q=${encodeURIComponent(cleanQuery)}` +
    `&page=${page}&size=20`;

  const data = await getFromApi(accessToken, path);

  if (!data || typeof data !== 'object') {
    throw new Error('Nieprawidłowa odpowiedź API.');
  }

  const result = data as Partial<PublicUsersPage>;

  if (
    !Array.isArray(result.content) ||
    !result.content.every(isPublicUser) ||
    !result.page ||
    !Number.isSafeInteger(result.page.number) ||
    !Number.isSafeInteger(result.page.totalPages) ||
    !Number.isSafeInteger(result.page.totalElements)
  ) {
    throw new Error(
      'Serwer zwrócił nieprawidłową listę profili.'
    );
  }

  return result as PublicUsersPage;
}

export async function fetchPublicProfile(
  accessToken: string,
  userId: number
): Promise<PublicProfile> {
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    throw new Error('Nieprawidłowy identyfikator profilu.');
  }

  const data = await getFromApi(
    accessToken,
    `/api/users/${userId}`
  );

  if (!isPublicUser(data)) {
    throw new Error(
      'Serwer zwrócił nieprawidłowe dane profilu.'
    );
  }

  const result = data as PublicProfile;

  if (
    !Array.isArray(result.trips) ||
    !result.trips.every(
      (trip) =>
        Number.isSafeInteger(trip.id) &&
        typeof trip.name === 'string' &&
        typeof trip.startDate === 'string'
    )
  ) {
    throw new Error(
      'Serwer zwrócił nieprawidłowe dane podróży.'
    );
  }

  return result;
}
