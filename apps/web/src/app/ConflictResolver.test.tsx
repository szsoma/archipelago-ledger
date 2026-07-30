// @vitest-environment jsdom
import '../test/setup';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createWorld } from '@archipelago/simulation';
import { describe, expect, it, vi } from 'vitest';
import { ConflictResolver } from './ConflictResolver';
import type { SaveCandidate } from '../persistence/reconciliation';

function makeCandidate(overrides: Partial<SaveCandidate> = {}): SaveCandidate {
  const snapshot = createWorld(42);
  snapshot.revision = overrides.revision ?? 3;
  return {
    saveId: 'test-id',
    revision: snapshot.revision,
    checksum: 'a'.repeat(64),
    snapshot,
    modifiedAt: Date.now(),
    ...overrides,
  };
}

describe('ConflictResolver', () => {
  it('shows both save cards with key details', () => {
    const local = makeCandidate({ revision: 5 });
    const remote = makeCandidate({ revision: 3 });
    render(
      <ConflictResolver
        conflict={{
          reason: 'different-campaigns',
          local,
          remote,
        }}
        onResolve={vi.fn()}
        onExport={vi.fn()}
      />,
    );
    expect(screen.getByText('This device')).toBeDefined();
    expect(screen.getByText('Cloud save')).toBeDefined();
    expect(screen.getByText('Keep this device')).toBeDefined();
    expect(screen.getByText('Use cloud save')).toBeDefined();
    expect(screen.getByText('Export this device')).toBeDefined();
    expect(screen.getByText('Export cloud save')).toBeDefined();
  });

  it('calls onResolve with local choice', async () => {
    const onResolve = vi.fn().mockResolvedValue(undefined);
    const local = makeCandidate();
    const remote = makeCandidate();
    render(
      <ConflictResolver
        conflict={{ reason: 'different-campaigns', local, remote }}
        onResolve={onResolve}
        onExport={vi.fn()}
      />,
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Keep this device' }));
    expect(onResolve).toHaveBeenCalledWith('local');
  });

  it('calls onResolve with cloud choice', async () => {
    const onResolve = vi.fn().mockResolvedValue(undefined);
    const local = makeCandidate();
    const remote = makeCandidate();
    render(
      <ConflictResolver
        conflict={{ reason: 'different-campaigns', local, remote }}
        onResolve={onResolve}
        onExport={vi.fn()}
      />,
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Use cloud save' }));
    expect(onResolve).toHaveBeenCalledWith('cloud');
  });

  it('disables buttons while resolving', async () => {
    let resolve: () => void = () => {};
    const onResolve = vi
      .fn()
      .mockReturnValue(
        new Promise<void>((r) => {
          resolve = r;
        }),
      );
    const local = makeCandidate();
    const remote = makeCandidate();
    render(
      <ConflictResolver
        conflict={{ reason: 'different-campaigns', local, remote }}
        onResolve={onResolve}
        onExport={vi.fn()}
      />,
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Keep this device' }));
    const resolvedButtons = await screen.findAllByText(/Resolving/);
    expect(resolvedButtons.length).toBeGreaterThan(0);
    resolve();
  });
});
