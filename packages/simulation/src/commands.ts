import type { PortId, ShipClassId } from '@archipelago/content';
import { acceptContract, completeContract } from './contracts';
import {
  MAX_JOURNAL_ENTRIES,
  MAX_LEDGER_ENTRIES,
  type WorldState,
} from './model';
import { buyShip } from './shipyard';
import { applyTrade, type TradeIntent } from './trade';
import { advanceToNextEvent, depart } from './travel';

export type GameCommand =
  | { type: 'TRADE'; intent: TradeIntent }
  | { type: 'DEPART'; destination: PortId }
  | { type: 'ADVANCE_TO_EVENT' }
  | { type: 'ACCEPT_CONTRACT'; contractId: string }
  | { type: 'COMPLETE_CONTRACT'; contractId: string }
  | { type: 'BUY_SHIP'; classId: ShipClassId };

export function executeCommand(
  input: WorldState,
  command: GameCommand,
): WorldState {
  let state: WorldState;
  switch (command.type) {
    case 'TRADE':
      state = applyTrade(input, command.intent);
      break;
    case 'DEPART':
      state = depart(input, command.destination);
      break;
    case 'ADVANCE_TO_EVENT':
      state = advanceToNextEvent(input);
      break;
    case 'ACCEPT_CONTRACT':
      state = acceptContract(input, command.contractId);
      break;
    case 'COMPLETE_CONTRACT':
      state = completeContract(input, command.contractId);
      break;
    case 'BUY_SHIP':
      state = buyShip(input, command.classId);
      break;
  }
  state.revision = input.revision + 1;
  state.commandJournal.push({
    revision: state.revision,
    hour: state.nowHour,
    commandType: command.type,
    commandJson: JSON.stringify(command),
  });
  state.commandJournal = state.commandJournal.slice(-100);
  state.journal = state.journal.slice(-MAX_JOURNAL_ENTRIES);
  state.ledger = state.ledger.slice(-MAX_LEDGER_ENTRIES);
  return state;
}
