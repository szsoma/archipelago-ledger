// @vitest-environment jsdom
import '../test/setup';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createWorld } from '@archipelago/simulation';
import { describe, expect, it, vi } from 'vitest';
import { RecoveryPanel } from './RecoveryPanel';
import type { RecoveryRecord } from '../persistence/save-identity';

function makeRecovery(): RecoveryRecord {
  const snapshot = createWorld(42);
  snapshot.revision = 1;
  return {
    id: 'test-recovery',
    ownerId: 'guest:test',
    saveId: 'save-id',
    source: 'local',
    revision: 1,
    createdAt: Date.now(),
    checksum: 'a'.repeat(64),
    snapshot,
  };
}

describe('RecoveryPanel', () => {
  it('shows empty state when no recoveries', () => {
    render(
      <RecoveryPanel
        recoveries={[]}
        onRestore={vi.fn()}
        onDelete={vi.fn()}
        onExport={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText(/No recovery archives/)).toBeDefined();
  });

  it('shows recovery entries with source and revision', () => {
    render(
      <RecoveryPanel
        recoveries={[makeRecovery()]}
        onRestore={vi.fn()}
        onDelete={vi.fn()}
        onExport={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText(/local/)).toBeDefined();
    expect(screen.getByText(/Revision 1/)).toBeDefined();
  });

  it('calls onRestore when Restore is clicked', async () => {
    const onRestore = vi.fn().mockResolvedValue(undefined);
    render(
      <RecoveryPanel
        recoveries={[makeRecovery()]}
        onRestore={onRestore}
        onDelete={vi.fn()}
        onExport={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Restore' }));
    expect(onRestore).toHaveBeenCalled();
  });

  it('shows confirmation dialog on delete', async () => {
    render(
      <RecoveryPanel
        recoveries={[makeRecovery()]}
        onRestore={vi.fn()}
        onDelete={vi.fn()}
        onExport={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(screen.getByRole('alertdialog')).toBeDefined();
  });
});
