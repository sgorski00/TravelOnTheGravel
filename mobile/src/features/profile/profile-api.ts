
import {
  ApiHttpError,
  getMyProfile,
} from '@/features/auth/auth-api';

export type ProfileData = Awaited<
  ReturnType<typeof getMyProfile>
>;

export type UpdateProfilePayload = {
  username?: string;
  email?: string;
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

export async function updateMyProfile(
  accessToken: string,
  payload: UpdateProfilePayload
): Promise<ProfileData> {
  const response = await fetch(
    `${getApiBaseUrl()}/api/users/me`,
    {
      method: 'PATCH',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(payload),
    }
  );

  if (!response.ok) {
    if (response.status === 409) {
      const body = await response.text();

      if (body.includes('USERNAME_TAKEN')) {
        throw new Error(
          'Ta nazwa użytkownika jest już zajęta.'
        );
      }

      if (body.includes('EMAIL_TAKEN')) {
        throw new Error(
          'Ten adres e-mail jest już zajęty.'
        );
      }

      throw new Error(
        'Nazwa użytkownika lub adres e-mail są już zajęte.'
      );
    }

    if (response.status === 400) {
      throw new Error(
        'Serwer odrzucił dane. Sprawdź nazwę użytkownika i adres e-mail.'
      );
    }

    throw new ApiHttpError(response.status);
  }

  const data = (await response.json()) as ProfileData;

  if (
    !data ||
    typeof data.id !== 'number' ||
    typeof data.username !== 'string' ||
    typeof data.email !== 'string' ||
    typeof data.isPublic !== 'boolean'
  ) {
    throw new Error(
      'Serwer zwrócił nieprawidłowe dane profilu.'
    );
  }

  return data;
}
