export type PlaceSuggestion = {
  id: string;
  name: string;
  country: string;
  latitude: number;
  longitude: number;
  displayName?: string;
};

type PlaceResponse = {
  name: string;
  displayName: string | null;
  latitude: number;
  longitude: number;
  countryCode: string | null;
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

export async function searchPlaces(
  query: string,
  accessToken: string | null
): Promise<PlaceSuggestion[]> {
  const searchText = query.trim();

  if (searchText.length < 3) {
    return [];
  }

  if (!accessToken) {
    throw new Error('Brak aktywnej sesji. Zaloguj się ponownie.');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch(
      `${getApiBaseUrl()}/api/places/search?q=${encodeURIComponent(searchText)}`,
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        signal: controller.signal,
      }
    );

    if (!response.ok) {
      switch (response.status) {
        case 400:
          throw new Error('Wpisz co najmniej 3 znaki nazwy miejsca.');
        case 401:
          throw new Error('Sesja wygasła. Zaloguj się ponownie.');
        case 403:
          throw new Error('Nie masz dostępu do wyszukiwania miejsc.');
        case 429:
        case 503:
          throw new Error('Wyszukiwarka miejsc jest chwilowo niedostępna. Spróbuj ponownie.');
        default:
          throw new Error(`Nie udało się wyszukać miejsc (HTTP ${response.status}).`);
      }
    }

    let data: unknown;

    try {
      data = await response.json();
    } catch {
      throw new Error('Serwer zwrócił nieprawidłową odpowiedź wyszukiwania.');
    }

    if (!Array.isArray(data)) {
      throw new Error('Serwer zwrócił nieprawidłową listę miejsc.');
    }

    return (data as PlaceResponse[]).flatMap((place, index) => {
      if (
        !place ||
        typeof place.name !== 'string' ||
        !place.name.trim() ||
        !Number.isFinite(place.latitude) ||
        !Number.isFinite(place.longitude) ||
        place.latitude < -90 ||
        place.latitude > 90 ||
        place.longitude < -180 ||
        place.longitude > 180
      ) {
        return [];
      }

      const country =
        typeof place.countryCode === 'string' && place.countryCode.trim()
          ? place.countryCode.trim().toUpperCase()
          : 'Nieznany kraj';

      const displayName =
        typeof place.displayName === 'string' && place.displayName.trim()
          ? place.displayName.trim()
          : undefined;

      return [{
        id: `${index}-${place.latitude}-${place.longitude}`,
        name: place.name.trim(),
        country,
        latitude: place.latitude,
        longitude: place.longitude,
        displayName,
      }];
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Wyszukiwanie trwało zbyt długo. Spróbuj ponownie.');
    }

    if (error instanceof TypeError) {
      throw new Error('Nie można połączyć się z serwerem. Sprawdź internet i backend.');
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
