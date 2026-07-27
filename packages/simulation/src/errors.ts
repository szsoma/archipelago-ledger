export type DomainErrorCode =
  | 'NOT_DOCKED'
  | 'INVALID_QUANTITY'
  | 'INSUFFICIENT_MONEY'
  | 'INSUFFICIENT_STOCK'
  | 'INSUFFICIENT_CARGO'
  | 'INSUFFICIENT_CAPACITY'
  | 'INVALID_DESTINATION'
  | 'CONTRACT_NOT_AVAILABLE'
  | 'CONTRACT_NOT_COMPLETABLE'
  | 'INVALID_SHIP_PURCHASE';

export class DomainError extends Error {
  constructor(
    public readonly code: DomainErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'DomainError';
  }
}
