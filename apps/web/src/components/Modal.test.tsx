// @vitest-environment jsdom
import '../test/setup';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Modal } from './Modal';

describe('Modal', () => {
  it('opens as a modal dialog labelled by its heading', () => {
    render(
      <Modal labelledBy="test-heading" onClose={vi.fn()}>
        <h2 id="test-heading">Test dialog</h2>
      </Modal>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Test dialog' });
    expect(dialog).toBeVisible();
    expect(dialog).toHaveProperty('open', true);
  });

  it('closes on the native cancel event', () => {
    const onClose = vi.fn();
    render(
      <Modal labelledBy="test-heading" onClose={onClose}>
        <h2 id="test-heading">Test dialog</h2>
      </Modal>,
    );
    fireEvent(screen.getByRole('dialog'), new Event('cancel'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes when Escape is pressed', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <Modal labelledBy="test-heading" onClose={onClose}>
        <h2 id="test-heading">Test dialog</h2>
      </Modal>,
    );
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });
});
