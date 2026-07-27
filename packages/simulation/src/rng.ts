export interface RandomResult {
  value: number;
  nextState: number;
}

export function nextRandom(state: number): RandomResult {
  let next = state | 0;
  next ^= next << 13;
  next ^= next >>> 17;
  next ^= next << 5;
  const nextState = next >>> 0 || 0x6d2b79f5;
  return { value: nextState / 0x1_0000_0000, nextState };
}

export function randomInt(
  state: number,
  minimum: number,
  maximum: number,
): RandomResult {
  const result = nextRandom(state);
  return {
    value: minimum + Math.floor(result.value * (maximum - minimum + 1)),
    nextState: result.nextState,
  };
}
