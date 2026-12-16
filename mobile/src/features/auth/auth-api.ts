
export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
};

export type UserProfile = {
  id: number;
  email: string;
  username: string;
  isPublic: boolean;
  createdAt: string;
};

export class ApiHttpError extends Error {
  constructor(public readonly status: number) {
    super(`HTTP ${status}`);
    this.name = 'ApiHttpError';
  }
}

function apiUrl(path: string): string {
  const base = process.env.EXPO_PUBLIC_API_URL
    ?.trim()
    .replace(/\/+$/, '');

  if (!base) {
    throw new Error('Brak konfiguracji EXPO_PUBLIC_API_URL.');
  }

  return `${base}${path}`;
}

async function requestJson<T>(
  path: string,
  options: RequestInit
): Promise<T> {
  const response = await fetch(apiUrl(path), options);

  if (!response.ok) {
    throw new ApiHttpError(response.status);
  }

  return (await response.json()) as T;
}

export async function loginRequest(
  email: string,
  password: string
): Promise<AuthTokens> {
  return requestJson<AuthTokens>('/api/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email,
      password,
    }),
  });
}

export async function refreshRequest(
  refreshToken: string
): Promise<AuthTokens> {
  return requestJson<AuthTokens>('/api/auth/refresh', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      refreshToken,
    }),
  });
}

export async function getMyProfile(
  accessToken: string
): Promise<UserProfile> {
  return requestJson<UserProfile>('/api/users/me', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
}

export async function logoutRequest(
  refreshToken: string
): Promise<void> {
  const response = await fetch(apiUrl('/api/auth/logout'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      refreshToken,
    }),
  });

  if (!response.ok) {
    throw new ApiHttpError(response.status);
  }
}

export async function registerRequest(
  email: string,
  username: string,
  password: string,
  passwordConfirmation: string
): Promise<UserProfile> {
  return requestJson<UserProfile>('/api/auth/register', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email,
      username,
      password,
      passwordConfirmation,
    }),
  });
}

export async function requestPasswordReset(
  email: string
): Promise<void> {
  const response = await fetch(
    apiUrl('/api/auth/password-reset/request'),
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    }
  );

  if (!response.ok) {
    throw new ApiHttpError(response.status);
  }
}

export async function confirmPasswordReset(
  token: string,
  password: string,
  passwordConfirmation: string
): Promise<void> {
  const response = await fetch(
    apiUrl('/api/auth/password-reset/confirm'),
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        token,
        password,
        passwordConfirmation,
      }),
    }
  );

  if (!response.ok) {
    throw new ApiHttpError(response.status);
  }
}
