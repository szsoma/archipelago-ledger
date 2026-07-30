import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { AuthGateway, AuthState, UserIdentity } from './auth-types';

interface AuthContextValue {
  state: AuthState;
  requestCode(email: string): Promise<void>;
  verifyCode(email: string, code: string): Promise<void>;
  resetToGuest(): void;
  signOut(): Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('AuthProvider is not mounted');
  return value;
}

export function AuthProvider({
  gateway,
  children,
}: {
  gateway: AuthGateway;
  children: ReactNode;
}) {
  const [state, setState] = useState<AuthState>({ status: 'initializing' });

  useEffect(() => {
    let mounted = true;
    gateway
      .getIdentity()
      .then((identity) => {
        if (!mounted) return;
        if (identity) {
          setState({ status: 'authenticated', identity });
        } else {
          setState({
            status: 'guest',
            configured: gateway.isConfigured(),
          });
        }
      })
      .catch(() => {
        if (!mounted) return;
        setState({
          status: 'guest',
          configured: gateway.isConfigured(),
        });
      });

    const cleanup = gateway.subscribe((identity: UserIdentity | null) => {
      if (!mounted) return;
      if (identity) {
        setState({ status: 'authenticated', identity });
      } else {
        setState({
          status: 'guest',
          configured: gateway.isConfigured(),
        });
      }
    });

    return () => {
      mounted = false;
      cleanup();
    };
  }, [gateway]);

  const requestCode = useCallback(
    async (email: string) => {
      setState({ status: 'code-sent', email });
      await gateway.requestCode(email);
    },
    [gateway],
  );

  const verifyCode = useCallback(
    async (email: string, code: string) => {
      setState({ status: 'verifying', email });
      try {
        const identity = await gateway.verifyCode(email, code);
        setState({ status: 'authenticated', identity });
      } catch (error) {
        setState({
          status: 'error',
          configured: gateway.isConfigured(),
          message:
            error instanceof Error ? error.message : 'Verification failed',
          email,
        });
      }
    },
    [gateway],
  );

  const resetToGuest = useCallback(() => {
    setState({
      status: 'guest',
      configured: gateway.isConfigured(),
    });
  }, [gateway]);

  const signOut = useCallback(async () => {
    await gateway.signOut();
  }, [gateway]);

  return (
    <AuthContext.Provider
      value={{ state, requestCode, verifyCode, resetToGuest, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}
