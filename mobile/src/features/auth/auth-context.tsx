
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from 'react';

import {
  ApiHttpError,
  getMyProfile,
  loginRequest,
  logoutRequest,
  refreshRequest,
  type AuthTokens,
  type UserProfile,
} from './auth-api';

import {
  clearRefreshToken,
  readRefreshToken,
  saveRefreshToken,
} from './auth-storage';

type Session = {
  tokens: AuthTokens;
  user: UserProfile;
};

type AuthContextValue = {
  user: UserProfile | null;
  accessToken: string | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const savedToken = await readRefreshToken();

        if (!savedToken) {
          return;
        }

        const tokens = await refreshRequest(savedToken);
        const user = await getMyProfile(tokens.accessToken);

        await saveRefreshToken(tokens.refreshToken);

        if (active) {
          setSession({ tokens, user });
        }
      } catch (error) {
        if (
          error instanceof ApiHttpError &&
          error.status === 401
        ) {
          await clearRefreshToken().catch(() => undefined);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void restoreSession();

    return () => {
      active = false;
    };
  }, []);

  async function signIn(
    email: string,
    password: string
  ): Promise<void> {
    const tokens = await loginRequest(email, password);
    const user = await getMyProfile(tokens.accessToken);

    await saveRefreshToken(tokens.refreshToken);

    setSession({
      tokens,
      user,
    });
  }

  async function signOut(): Promise<void> {
    const token = session?.tokens.refreshToken;

    await clearRefreshToken();

    setSession(null);

    if (token) {
      // Lokalna sesja jest już zakończona.
      // Błąd sieci nie blokuje wylogowania z aplikacji.
      void logoutRequest(token).catch(() => undefined);
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        accessToken: session?.tokens.accessToken ?? null,
        isLoading,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth wymaga AuthProvider.');
  }

  return context;
}
