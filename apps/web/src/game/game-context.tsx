import type { PortId } from '@archipelago/content';
import type {
  GameCommand,
  GameView,
  TradeIntent,
  TradeQuote,
  VoyageQuote,
} from '@archipelago/simulation';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import type { UserIdentity } from '../auth/auth-types';
import { useAuth } from '../auth/AuthProvider';
import type { RecoveryRecord } from '../persistence/save-identity';
import type { SyncState } from '../persistence/save-sync-coordinator';
import type { GameController } from './game-controller';

export interface GameActions {
  command(command: GameCommand): Promise<void>;
  quoteTrade(intent: TradeIntent): Promise<TradeQuote>;
  quoteVoyage(destination: PortId): Promise<VoyageQuote>;
  exportBackup(): Promise<Blob>;
  importBackup(blob: Blob): Promise<void>;
  startNewGame(): Promise<void>;
}

export interface SaveActions {
  retrySync(): Promise<void>;
  resolveSaveConflict(choice: 'local' | 'cloud'): Promise<void>;
  prepareSignOut(): Promise<'ready' | 'unsynced'>;
  listRecoveries(): Promise<RecoveryRecord[]>;
  restoreRecovery(id: string): Promise<void>;
  deleteRecovery(id: string): Promise<void>;
  exportRecovery(id: string): Promise<Blob>;
}

interface GameContextValue {
  status: 'loading' | 'ready' | 'error';
  error: string | null;
  view: GameView | null;
  actions: GameActions;
  syncState: SyncState;
  saveActions: SaveActions;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({
  controller,
  children,
}: {
  controller: GameController;
  children: ReactNode;
}) {
  const [status, setStatus] = useState<GameContextValue['status']>('loading');
  const [error, setError] = useState<string | null>(null);
  const { state: authState } = useAuth();

  const view = useSyncExternalStore(
    controller.subscribe,
    controller.getView,
    controller.getView,
  );

  const syncState = useSyncExternalStore(
    controller.subscribeSync,
    controller.getSyncState,
    controller.getSyncState,
  );

  useEffect(() => {
    let active = true;
    let identity: UserIdentity | null = null;
    if (authState.status === 'authenticated') {
      identity = authState.identity;
    }

    void controller
      .initialize(identity)
      .then(() => {
        if (active) setStatus('ready');
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(reason instanceof Error ? reason.message : 'Startup failed');
        setStatus('error');
      });
    return () => {
      active = false;
    };
  }, [controller]);

  useEffect(() => {
    let identity: UserIdentity | null = null;
    if (authState.status === 'authenticated') {
      identity = authState.identity;
    }

    if (authState.status !== 'initializing' && status === 'ready') {
      setStatus('loading');
      void controller
        .switchIdentity(identity)
        .then(() => setStatus('ready'))
        .catch((reason: unknown) => {
          setError(reason instanceof Error ? reason.message : 'Identity switch failed');
          setStatus('ready');
        });
    }
  }, [authState.status]);

  const actions = useMemo<GameActions>(
    () => ({
      command: (command) => controller.command(command),
      quoteTrade: (intent) => controller.quoteTrade(intent),
      quoteVoyage: (destination) => controller.quoteVoyage(destination),
      exportBackup: () => controller.exportBackup(),
      importBackup: async (blob) => {
        setStatus('loading');
        try {
          await controller.importBackup(blob);
          setError(null);
          setStatus('ready');
        } catch (reason) {
          setError(reason instanceof Error ? reason.message : 'Import failed');
          setStatus('error');
        }
      },
      startNewGame: async () => {
        setStatus('loading');
        try {
          await controller.startNewGame();
          setError(null);
          setStatus('ready');
        } catch (reason) {
          setError(reason instanceof Error ? reason.message : 'Reset failed');
          setStatus('error');
        }
      },
    }),
    [controller],
  );

  const saveActions = useMemo<SaveActions>(
    () => ({
      retrySync: () => controller.retrySync(),
      resolveSaveConflict: (choice) =>
        controller.resolveSaveConflict(choice),
      prepareSignOut: () => controller.prepareSignOut(),
      listRecoveries: () => controller.listRecoveries(),
      restoreRecovery: (id) => controller.restoreRecovery(id),
      deleteRecovery: (id) => controller.deleteRecovery(id),
      exportRecovery: (id) => controller.exportRecovery(id),
    }),
    [controller],
  );

  return (
    <GameContext.Provider
      value={{ status, error, view, actions, syncState, saveActions }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame(): GameContextValue {
  const value = useContext(GameContext);
  if (!value) throw new Error('useGame requires GameProvider');
  return value;
}
