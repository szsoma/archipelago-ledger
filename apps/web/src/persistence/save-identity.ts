import type { WorldState } from '@archipelago/simulation';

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
