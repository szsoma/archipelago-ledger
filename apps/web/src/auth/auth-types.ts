export interface UserIdentity {
  userId: string;
  email: string;
}

export type AuthState =
  | { status: 'initializing' }
  | { status: 'guest'; configured: boolean }
  | { status: 'code-sent'; email: string }
  | { status: 'verifying'; email: string }
  | { status: 'authenticated'; identity: UserIdentity }
  | { status: 'error'; configured: boolean; message: string; email?: string };

export interface AuthGateway {
  isConfigured(): boolean;
  getIdentity(): Promise<UserIdentity | null>;
  requestCode(email: string): Promise<void>;
  verifyCode(email: string, code: string): Promise<UserIdentity>;
  signOut(): Promise<void>;
  subscribe(listener: (identity: UserIdentity | null) => void): () => void;
}
