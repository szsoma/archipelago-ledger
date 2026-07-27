# Trading Vertical Slice Acceptance

The slice is releasable only when all of these gates pass from a clean checkout:

```bash
rtk pnpm benchmark:balance
rtk pnpm verify
rtk git diff --check
```

The balance harness must cover 1,000 seeds and 20 voyage legs per seed, report
zero invariant failures, produce profit in at least 600 runs, and expose at
least two positive-margin direct routes from the initial port.

Playwright runs the same complete game in a 360×800 mobile viewport and desktop
Chromium. Acceptance covers quoted marginal prices, manual buy/sell, direct
travel, discovery, exact arrival pauses, IndexedDB resume, corrupt-newest-save
fallback, keyboard-only trade, 48-pixel controls, service-worker control, and
offline reload.

Performance review uses a production build. The initial compressed application
and required assets must stay below 12 MB. Long-task observation during the
trading journey must show no UI task above 50 ms; simulation timing remains
outside the main thread. Autosave duration must remain below 250 ms in the
browser trace.
