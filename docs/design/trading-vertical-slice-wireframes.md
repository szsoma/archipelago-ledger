# Trading Vertical Slice Wireframes

## Portrait map, 360×800

```text
┌──────────────────────────────────┐
│ Archipelago Ledger   500 crowns │
│ Day 1                            │
├──────────────────────────────────┤
│ Regional map                     │
│ ┌──────────────────────────────┐ │
│ │  ● Bellwater      ● Windward│ │
│ │ ╱         ╲       ╱          │ │
│ │● Azurehaven ● Coral Reach    │ │
│ │               ╲  ● Driftwood│ │
│ │                  ╲ ● Ember   │ │
│ └──────────────────────────────┘ │
│ Direct routes from Azurehaven    │
│ [Plot route to Bellwater]        │
│ [Plot route to Coral Reach]      │
├──────────────────────────────────┤
│ Map  Port  Fleet  Ledger Journal │
└──────────────────────────────────┘
```

## Portrait trade sheet

```text
┌──────────────────────────────────┐
│ Azurehaven market                │
│ Grain  Stock 120  Buy 9  Sell 8 │
│                         [Buy]    │
│                                  │
│ ┌──────────────────────────────┐ │
│ │ Buy Grain                   │ │
│ │ Quantity [ 5 ]              │ │
│ │ Total: 47 crowns            │ │
│ │ First unit 9; last unit 10  │ │
│ │ Cargo used after trade: 5   │ │
│ │ [Cancel] [Confirm purchase] │ │
│ └──────────────────────────────┘ │
└──────────────────────────────────┘
```

## Desktop shell

```text
┌────────────────────────────────────────────────────────────┐
│ Archipelago Ledger   Day 1                     500 crowns │
├────────────┬───────────────────────────────────────────────┤
│ Map        │ Regional map                                  │
│ Port       │                                               │
│ Fleet      │ Canvas / focused screen                       │
│ Ledger     │                                               │
│ Journal    │ Context panel or route preview                │
└────────────┴───────────────────────────────────────────────┘
```

All canvas selections have adjacent labeled buttons. The trade sheet is a
modal dialog with a sticky confirmation row; no required action depends on
hover, color alone, dragging, or sub-44-pixel controls.
