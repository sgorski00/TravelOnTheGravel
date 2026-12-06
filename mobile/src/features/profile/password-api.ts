
import { ApiHttpError } from '@/features/auth/auth-api';

export type ChangePasswordPayload = {
  currentPassword: string;
  newPassword: string;
  newPasswordConfirmation: string;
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

export async function changeMyPassword(
  accessToken: string,
  payload: ChangePasswordPayload
): Promise<void> {
  const response = await fetch(
    `${getApiBaseUrl()}/api/users/me/password`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(payload),
    }
  );

  if (response.ok) {
    return;
  }

  if (response.status === 400) {
    const body = await response.text();

    if (body.includes('INVALID_CURRENT_PASSWORD')) {
      throw new Error('Podane obecne hasło jest nieprawidłowe.');
    }

    throw new Error(
      'Nie udało się zmienić hasła. Sprawdź poprawność danych.'
    );
  }

  throw new ApiHttpError(response.status);
}
