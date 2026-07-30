import type { PortId } from '@archipelago/content';
import type { GameView, VoyageQuote } from '@archipelago/simulation';
import { useEffect, useState } from 'react';
import type { GameActions } from '../game/game-context';

interface QuoteRequestContext {
  selectedPortId: PortId;
  originPortId: PortId;
  revision: number;
}

interface QuoteResult {
  context: QuoteRequestContext;
  quote: VoyageQuote | null;
  quoteError: string | null;
}

function sameContext(
  left: QuoteRequestContext,
  right: QuoteRequestContext,
): boolean {
  return (
    left.selectedPortId === right.selectedPortId &&
    left.originPortId === right.originPortId &&
    left.revision === right.revision
  );
}

export function useVoyageQuote(
  view: GameView,
  actions: GameActions,
  selectedPortId: PortId | null,
): { quote: VoyageQuote | null; quoteError: string | null } {
  const [result, setResult] = useState<QuoteResult | null>(null);
  const originPortId =
    view.location.kind === 'docked' ? view.location.portId : null;
  const currentContext =
    selectedPortId && originPortId && selectedPortId !== originPortId
      ? {
          selectedPortId,
          originPortId,
          revision: view.revision,
        }
      : null;

  useEffect(() => {
    if (!currentContext) {
      setResult(null);
      return;
    }

    const requestContext = currentContext;
    setResult({
      context: requestContext,
      quote: null,
      quoteError: null,
    });
    let active = true;
    void actions
      .quoteVoyage(requestContext.selectedPortId)
      .then((nextQuote) => {
        if (active) {
          setResult({
            context: requestContext,
            quote: nextQuote,
            quoteError: null,
          });
        }
      })
      .catch((reason: unknown) => {
        if (active) {
          setResult({
            context: requestContext,
            quote: null,
            quoteError:
              reason instanceof Error ? reason.message : 'Route failed',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [actions, selectedPortId, originPortId, view.revision]);

  if (
    !result ||
    !currentContext ||
    !sameContext(result.context, currentContext)
  ) {
    return { quote: null, quoteError: null };
  }

  return { quote: result.quote, quoteError: result.quoteError };
}
