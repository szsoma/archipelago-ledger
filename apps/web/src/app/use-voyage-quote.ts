import type { PortId } from '@archipelago/content';
import type { GameView, VoyageQuote } from '@archipelago/simulation';
import { useEffect, useState } from 'react';
import type { GameActions } from '../game/game-context';

export function useVoyageQuote(
  view: GameView,
  actions: GameActions,
  selectedPortId: PortId | null,
): { quote: VoyageQuote | null; quoteError: string | null } {
  const [quote, setQuote] = useState<VoyageQuote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  useEffect(() => {
    setQuote(null);
    setQuoteError(null);
    if (
      !selectedPortId ||
      view.location.kind === 'at-sea' ||
      selectedPortId === view.location.portId
    ) {
      return;
    }

    let active = true;
    void actions
      .quoteVoyage(selectedPortId)
      .then((nextQuote) => {
        if (active) setQuote(nextQuote);
      })
      .catch((reason: unknown) => {
        if (active) {
          setQuoteError(
            reason instanceof Error ? reason.message : 'Route failed',
          );
        }
      });
    return () => {
      active = false;
    };
  }, [actions, selectedPortId, view.location, view.revision]);

  return { quote, quoteError };
}
