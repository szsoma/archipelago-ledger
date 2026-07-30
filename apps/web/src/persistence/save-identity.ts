import type { WorldState } from '@archipelago/simulation';
import { PORTS_BY_ID, SHIP_CLASSES_BY_ID } from '@archipelago/content';
import type { SaveCandidate } from './reconciliation';

export type GuestOwnerId = `guest:${string}`;
export type UserOwnerId = `user:${string}`;
export type OwnerId = GuestOwnerId | UserOwnerId;
export type CampaignSlot = 'primary';

export interface CampaignRef {
  ownerId: OwnerId;
  saveId: string;
  slot: CampaignSlot;
}

export interface CampaignRecord extends CampaignRef {
  id: string;
  createdAt: number;
  updatedAt: number;
  lastSyncedRevision: number | null;
  lastSyncedChecksum: string | null;
}

export interface RecoveryRecord {
  id: string;
  ownerId: OwnerId;
  saveId: string;
  source: 'local' | 'cloud';
  revision: number;
  createdAt: number;
  checksum: string;
  snapshot: WorldState;
}

export interface AppSetting {
  key: 'guestOwnerId';
  value: GuestOwnerId;
}

export const toUserOwnerId = (userId: string): UserOwnerId =>
  `user:${userId}`;

export interface SaveSummary {
  saveId: string;
  location: string;
  ship: string;
  day: number;
  money: number;
  revision: number;
  modifiedAt: number;
}

export function summarizeSave(candidate: SaveCandidate): SaveSummary {
  const snapshot = candidate.snapshot;
  const location =
    snapshot.location.kind === 'docked'
      ? PORTS_BY_ID[snapshot.location.portId]?.name ?? snapshot.location.portId
      : `Sailing to ${PORTS_BY_ID[snapshot.location.voyage.to]?.name ?? snapshot.location.voyage.to}`;
  const ship =
    SHIP_CLASSES_BY_ID[snapshot.player.ship.classId]?.name ??
    snapshot.player.ship.classId;
  const day = Math.floor(snapshot.nowHour / 24) + 1;

  return {
    saveId: candidate.saveId,
    location,
    ship,
    day,
    money: snapshot.player.money,
    revision: candidate.revision,
    modifiedAt: candidate.modifiedAt,
  };
}
