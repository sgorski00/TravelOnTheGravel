
export type PlaceSuggestion = {
  id: string;
  name: string;
  country: string;
  latitude: number;
  longitude: number;
};

type GeocodingPlace = {
  id?: number;
  name?: string;
  latitude?: number;
  longitude?: number;
  country?: string;
  country_code?: string;
  admin1?: string;
};

type GeocodingResponse = {
  results?: GeocodingPlace[];
  error?: boolean;
  reason?: string;
};

const API_URL =
  'https://geocoding-api.open-meteo.com/v1/search';

export async function searchPlaces(
  query: string
): Promise<PlaceSuggestion[]> {
  const searchText = query.trim();

  if (searchText.length < 2) {
    return [];
  }

  const url =
    `${API_URL}?name=${encodeURIComponent(searchText)}` +
    '&count=10&language=pl&format=json';

  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, 10000);

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(
        `Usługa wyszukiwania jest niedostępna (HTTP ${response.status}).`
      );
    }

    const data =
      (await response.json()) as GeocodingResponse;

    if (data.error) {
      throw new Error(
        data.reason || 'Nie udało się wyszukać miejsc.'
      );
    }

    if (!data.results) {
      return [];
    }

    if (!Array.isArray(data.results)) {
      throw new Error(
        'Usługa zwróciła nieprawidłowe dane.'
      );
    }

    return data.results
      .filter(
        (place) =>
          typeof place.name === 'string' &&
          place.name.trim().length > 0 &&
          typeof place.latitude === 'number' &&
          Number.isFinite(place.latitude) &&
          typeof place.longitude === 'number' &&
          Number.isFinite(place.longitude)
      )
      .map((place) => {
        const name = place.name!;
        const latitude = place.latitude!;
        const longitude = place.longitude!;
        const countryName =
          place.country || place.country_code || 'Nieznany kraj';

        const region =
          place.admin1 &&
          place.admin1.toLowerCase() !== name.toLowerCase()
            ? `${place.admin1}, `
            : '';

        return {
          id: String(
            place.id ?? `${name}-${latitude}-${longitude}`
          ),
          name,
          country: `${region}${countryName}`,
          latitude,
          longitude,
        };
      });
  } catch (error) {
    if (
      error instanceof Error &&
      error.name === 'AbortError'
    ) {
      throw new Error(
        'Przekroczono czas wyszukiwania. Spróbuj ponownie.'
      );
    }

    if (
      error instanceof Error &&
      (
        error.message.startsWith('Usługa') ||
        error.message.startsWith('Nie udało')
      )
    ) {
      throw error;
    }

    throw new Error(
      'Nie można połączyć się z wyszukiwarką. Sprawdź internet.'
    );
  } finally {
    clearTimeout(timeout);
  }
}
