import { ApiHttpError } from '@/features/auth/auth-api';

export type ApiErrorKind =
  | 'validation'
  | 'unauthorized'
  | 'forbidden'
  | 'not-found'
  | 'conflict'
  | 'unavailable'
  | 'server'
  | 'network'
  | 'unknown';

type ErrorDetails = {
  kind: ApiErrorKind;
  message: string;
  retryable: boolean;
};

export function describeApiError(error: unknown): ErrorDetails {
  if (error instanceof ApiHttpError) {
    switch (error.status) {
      case 400:
      case 422:
        return {
          kind: 'validation',
          message: 'Nieprawidłowe dane. Sprawdź wprowadzone informacje.',
          retryable: false,
        };
      case 401:
        return {
          kind: 'unauthorized',
          message: 'Sesja wygasła lub jest nieprawidłowa. Zaloguj się ponownie.',
          retryable: false,
        };
      case 403:
        return {
          kind: 'forbidden',
          message: 'Nie masz dostępu do tych danych lub tej operacji.',
          retryable: false,
        };
      case 404:
        return {
          kind: 'not-found',
          message: 'Nie znaleziono zasobu lub nie jest on dostępny.',
          retryable: false,
        };
      case 409:
        return {
          kind: 'conflict',
          message: 'Nie można zapisać zmian. Dane mogą już istnieć lub zostały zmienione.',
          retryable: false,
        };
      case 429:
        return {
          kind: 'unavailable',
          message: 'Zbyt wiele zapytań. Spróbuj ponownie za chwilę.',
          retryable: true,
        };
      case 502:
      case 503:
      case 504:
        return {
          kind: 'unavailable',
          message: 'Usługa jest chwilowo niedostępna. Spróbuj ponownie.',
          retryable: true,
        };
      default:
        return {
          kind: error.status >= 500 ? 'server' : 'unknown',
          message:
            error.status >= 500
              ? 'Wystąpił błąd serwera. Spróbuj ponownie później.'
              : 'Nie udało się wykonać operacji.',
          retryable: error.status >= 500,
        };
    }
  }

  if (error instanceof Error) {
    if (error.name === 'AbortError') {
      return {
        kind: 'network',
        message: 'Przekroczono czas oczekiwania. Spróbuj ponownie.',
        retryable: true,
      };
    }

    if (/fetch failed|failed to fetch|network request failed|connectexception|failed to connect|econnrefused|etimedout|enotfound|network is unreachable|unable to resolve host|load failed|networkerror|sockettimeout/i.test(error.message)) {
      return {
        kind: 'network',
        message: 'Nie można połączyć się z serwerem. Sprawdź połączenie i spróbuj ponownie.',
        retryable: true,
      };
    }

    const message = error.message.trim();
    if (message === 'Brak aktywnej sesji.' || message === 'Brak aktywnej sesji. Zaloguj się ponownie.') {
      return describeApiError(new ApiHttpError(401));
    }

    // Only known, local messages may be displayed. Never expose raw exceptions.
    if (safeMessages.has(message)) {
      return { kind: 'validation', message, retryable: false };
    }
  }

  return {
    kind: 'unknown',
    message: 'Wystąpił nieoczekiwany błąd. Spróbuj ponownie.',
    retryable: false,
  };
}

const safeMessages = new Set([
  'Ta nazwa użytkownika jest już zajęta.',
  'Ten adres e-mail jest już zajęty.',
  'Nazwa użytkownika lub adres e-mail są już zajęte.',
  'Serwer odrzucił przesłane dane profilu.',
  'Podane obecne hasło jest nieprawidłowe.',
  'Nie udało się zmienić hasła. Sprawdź poprawność danych.',
  'Nieprawidłowa nazwa punktu.',
  'Nieprawidłowe współrzędne punktu.',
  'Wybrane miejsce nie ma prawidłowych współrzędnych.',
  'Nie wybrano podróży do edycji.',
  'Nie wybrano podróży do dodania punktu.',
  'Nie znaleziono wybranej podróży.',
  'Nie wybrano punktu do edycji.',
  'Nie wybrano podróży.',
  'Nie znaleziono punktu podróży.',
  'Nie wybrano podróży do usunięcia.',
  'Wpisz co najmniej 2 znaki nazwy użytkownika.',
]);

export function getApiErrorMessage(error: unknown): string {
  return describeApiError(error).message;
}

export function getLoginErrorMessage(error: unknown): string {
  if (error instanceof ApiHttpError) {
    if (error.status === 401) return 'Nieprawidłowy e-mail lub hasło.';
    if (error.status === 403) return 'Brak dostępu do tego konta.';
  }
  return getApiErrorMessage(error);
}
