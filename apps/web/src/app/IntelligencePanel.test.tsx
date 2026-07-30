// @vitest-environment jsdom
import '../test/setup';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CaptainsLogDrawer } from './CaptainsLogDrawer';
import { IntelligencePanel } from './IntelligencePanel';
import type { CommandIntelligence } from './intelligence';

const intelligence: CommandIntelligence = {
  objective: 'Deliver 4 Grain to Nassau',
  deadlines: [
    {
      contractId: 'delivery-1',
      label: '4 Grain to Nassau',
      deadlineHour: 48,
      hoursRemaining: 24,
    },
  ],
  voyage: 'Tortuga → Nassau · arrives Day 2, 12:00',
  market: {
    portName: 'Nassau',
    goods: [
      {
        goodId: 'grain',
        goodName: 'Grain',
        selectedBuy: 15,
        selectedSell: 13,
        currentSell: 10,
        sellDifference: 3,
      },
      {
        goodId: 'cotton',
        goodName: 'Cotton',
        selectedBuy: 25,
        selectedSell: 20,
        currentSell: 24,
        sellDifference: -4,
      },
    ],
  },
  opportunities: [
    {
      goodId: 'grain',
      goodName: 'Grain',
      portId: 'bellwater',
      portName: 'Nassau',
      quantity: 4,
      unitSellPrice: 13,
      projectedGross: 52,
    },
  ],
  recentEvents: [
    { id: 'event-5', hour: 5, level: 'log', message: 'Newest event' },
    { id: 'event-4', hour: 4, level: 'log', message: 'Older event' },
  ],
};

describe('IntelligencePanel', () => {
  it('renders available command sections and signed selected-port differences', () => {
    render(
      <IntelligencePanel intelligence={intelligence} onOpenPrices={vi.fn()} />,
    );

    const panel = screen.getByLabelText('Intelligence');
    expect(panel).not.toHaveClass('command-intelligence-panel--drawer');
    for (const heading of [
      'Objective',
      'Deadlines',
      'Voyage',
      'Market comparison: Nassau',
      'Opportunities',
      "Captain's Log",
    ]) {
      expect(
        within(panel).getByRole('heading', { name: heading }),
      ).toBeVisible();
    }
    expect(within(panel).getByText('+3')).toBeVisible();
    expect(within(panel).getByText('-4')).toBeVisible();
    const marketTable = within(panel).getByRole('table', {
      name: 'Market comparison for Nassau',
    });
    expect(
      within(marketTable).getByRole('columnheader', {
        name: 'Sell vs current',
      }),
    ).toBeVisible();
  });

  it('labels the deadline hour as due now and only negative time as overdue', () => {
    const boundaryIntelligence: CommandIntelligence = {
      ...intelligence,
      deadlines: [
        {
          ...intelligence.deadlines[0]!,
          contractId: 'due-now',
          hoursRemaining: 0,
        },
        {
          ...intelligence.deadlines[0]!,
          contractId: 'overdue',
          hoursRemaining: -1,
        },
      ],
    };

    render(
      <IntelligencePanel
        intelligence={boundaryIntelligence}
        onOpenPrices={vi.fn()}
      />,
    );

    expect(screen.getByText(/due now/)).toBeVisible();
    expect(screen.getByText(/overdue/)).toBeVisible();
  });

  it('shows recent events newest first and opens Prices', async () => {
    const user = userEvent.setup();
    const onOpenPrices = vi.fn();
    render(
      <IntelligencePanel
        intelligence={intelligence}
        onOpenPrices={onOpenPrices}
      />,
    );

    const log = screen.getByRole('region', { name: "Captain's Log" });
    const events = within(log).getAllByRole('listitem');
    expect(events[0]).toHaveTextContent('Newest event');
    expect(events[1]).toHaveTextContent('Older event');

    await user.click(screen.getByRole('button', { name: 'Prices' }));
    expect(onOpenPrices).toHaveBeenCalledOnce();
  });
});

describe('CaptainsLogDrawer', () => {
  it('renders the supplied intelligence and closes through Modal on Escape', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <CaptainsLogDrawer
        intelligence={intelligence}
        onClose={onClose}
        onOpenPrices={vi.fn()}
      />,
    );

    const dialog = screen.getByRole('dialog', { name: "Captain's Log" });
    expect(within(dialog).getByLabelText('Intelligence')).toHaveClass(
      'command-intelligence-panel--drawer',
    );
    expect(within(dialog).getByText(intelligence.objective)).toBeVisible();
    expect(
      within(dialog).getByRole('heading', {
        name: 'Market comparison: Nassau',
      }),
    ).toBeVisible();

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('closes before opening Prices', async () => {
    const user = userEvent.setup();
    const calls: string[] = [];
    render(
      <CaptainsLogDrawer
        intelligence={intelligence}
        onClose={() => calls.push('close')}
        onOpenPrices={() => calls.push('prices')}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Prices' }));

    expect(calls).toEqual(['close', 'prices']);
  });
});
