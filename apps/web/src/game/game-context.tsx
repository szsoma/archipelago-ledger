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
import type { GameController } from './game-controller';

export interface GameActions {
  command(command: GameCommand): Promise<void>;
  quoteTrade(intent: TradeIntent): Promise<TradeQuote>;
  quoteVoyage(destination: PortId): Promise<VoyageQuote>;
  exportBackup(): Promise<Blob>;
  importBackup(blob: Blob): Promise<void>;
  startNewGame(): Promise<void>;
}

interface GameContextValue {
  status: 'loading' | 'ready' | 'error';
  error: string | null;
  view: GameView | null;
  actions: GameActions;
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
  const view = useSyncExternalStore(
    controller.subscribe,
    controller.getView,
    controller.getView,
  );

  useEffect(() => {
    let active = true;
    void controller
      .initialize()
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

  return (
    <GameContext.Provider value={{ status, error, view, actions }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame(): GameContextValue {
  const value = useContext(GameContext);
  if (!value) throw new Error('useGame requires GameProvider');
  return value;
}
