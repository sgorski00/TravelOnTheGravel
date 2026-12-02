
const apiUrl = process.env.EXPO_PUBLIC_API_URL;

if (!apiUrl) {
  throw new Error('Brak konfiguracji EXPO_PUBLIC_API_URL');
}

export const API_URL: string = apiUrl;

export type HealthResponse = {
  status: string;
  groups?: string[];
};

export async function getApiHealth(): Promise<HealthResponse> {
  const response = await fetch(`${API_URL}/actuator/health`);

  if (!response.ok) {
    throw new Error(`Błąd serwera HTTP ${response.status}`);
  }

  return (await response.json()) as HealthResponse;
}
