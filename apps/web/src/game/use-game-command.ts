import type { GameCommand } from '@archipelago/simulation';
import { useCallback, useState } from 'react';
import type { GameActions } from './game-context';

export function useGameCommand(actions: GameActions, fallbackMessage: string) {
  const [actionError, setActionError] = useState<string | null>(null);

  const runCommand = useCallback(
    async (command: GameCommand) => {
      setActionError(null);
      try {
        await actions.command(command);
      } catch (reason) {
        setActionError(
          reason instanceof Error ? reason.message : fallbackMessage,
        );
      }
    },
    [actions, fallbackMessage],
  );

  return { actionError, runCommand };
}
