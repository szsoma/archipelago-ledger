import { expect, test } from '@playwright/test';

test('desktop command frame exposes every command region', async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== 'desktop',
    'Desktop frame acceptance belongs to the desktop project.',
  );

  await page.goto('/?screen=fleet');

  await expect(page.getByText('Saved locally', { exact: true })).toBeVisible();
  await expect(
    page.getByRole('navigation', { name: 'Primary', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('main')).toBeVisible();
  await expect(page.getByLabel('Intelligence')).toBeVisible();
  await expect(
    page.getByRole('navigation', { name: 'Context commands' }),
  ).toBeVisible();
  await expect(
    page.getByRole('navigation', {
      name: 'Mobile primary',
      exact: true,
    }),
  ).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Fleet' })).toBeVisible();
});

test('mobile command frame exposes drawers and 48px touch targets', async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== 'mobile',
    'Mobile frame acceptance belongs to the mobile project.',
  );

  await page.setViewportSize({ width: 360, height: 480 });
  await page.goto('/?screen=fleet');

  const mobilePrimary = page.getByRole('navigation', {
    name: 'Mobile primary',
    exact: true,
  });
  await expect(mobilePrimary).toBeVisible();
  await expect(
    page.getByRole('navigation', { name: 'Primary', exact: true }),
  ).toBeHidden();
  await expect(page.getByLabel('Intelligence')).toBeHidden();

  async function readMobileFrameGeometry() {
    return page.evaluate(() => {
      const shell = document.querySelector<HTMLElement>('.command-shell');
      const deck = document.querySelector<HTMLElement>('.command-deck');
      const navigation = document.querySelector<HTMLElement>(
        '.command-mobile-navigation',
      );
      if (!shell || !deck || !navigation) {
        throw new Error('Expected the mobile command frame');
      }

      const deckBounds = deck.getBoundingClientRect();
      const navigationBounds = navigation.getBoundingClientRect();
      return {
        baseNavigationHeight: getComputedStyle(shell)
          .getPropertyValue('--mobile-nav-base-height')
          .trim(),
        deckBottomOffset: Number.parseFloat(getComputedStyle(deck).bottom),
        navigationHeight: navigationBounds.height,
        navigationMinHeight: Number.parseFloat(
          getComputedStyle(navigation).minHeight,
        ),
        verticalGap: navigationBounds.top - deckBounds.bottom,
        viewportBottomGap: window.innerHeight - navigationBounds.bottom,
      };
    });
  }

  function expectMobileFrameGeometry(
    geometry: Awaited<ReturnType<typeof readMobileFrameGeometry>>,
  ): void {
    expect(geometry.baseNavigationHeight).not.toBe('');
    expect(geometry.navigationMinHeight).toBeGreaterThanOrEqual(48);
    expect(geometry.navigationHeight).toBeGreaterThanOrEqual(
      geometry.navigationMinHeight,
    );
    expect(
      Math.abs(geometry.deckBottomOffset - geometry.navigationHeight),
    ).toBeLessThanOrEqual(1);
    expect(Math.abs(geometry.verticalGap)).toBeLessThanOrEqual(1);
    expect(Math.abs(geometry.viewportBottomGap)).toBeLessThanOrEqual(1);
  }

  expectMobileFrameGeometry(await readMobileFrameGeometry());

  await mobilePrimary.getByRole('link', { name: 'Map', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Regional map' }),
  ).toBeVisible();
  const pageScroll = await page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    return {
      scrollHeight: document.documentElement.scrollHeight,
      scrollY: window.scrollY,
      viewportHeight: window.innerHeight,
    };
  });
  expect(pageScroll.scrollHeight).toBeGreaterThan(pageScroll.viewportHeight);
  expect(pageScroll.scrollY).toBeGreaterThan(0);
  expectMobileFrameGeometry(await readMobileFrameGeometry());

  await mobilePrimary.getByRole('button', { name: 'More' }).click();
  const moreDrawer = page.getByRole('dialog');
  const captainsLog = moreDrawer.getByRole('button', {
    name: "Captain's Log",
  });
  await expect(captainsLog).toBeVisible();
  await captainsLog.click();
  await expect(
    page.getByRole('heading', { level: 2, name: "Captain's Log" }),
  ).toBeVisible();
  const captainsLogDrawer = page.getByRole('dialog');
  await expect(
    captainsLogDrawer.getByRole('heading', { name: 'Objective' }),
  ).toBeVisible();
  await expect(
    captainsLogDrawer.getByText('Build your trading company'),
  ).toBeVisible();
  const recentEvents = captainsLogDrawer.getByRole('region', {
    name: "Captain's Log",
  });
  await expect(recentEvents).toBeVisible();
  await expect(
    recentEvents.getByText(/Wayfinder is ready in Tortuga/),
  ).toBeVisible();

  const touchTargets = await page
    .locator('a:visible, button:visible, input:visible')
    .evaluateAll((controls) =>
      controls.map((control) => {
        const bounds = control.getBoundingClientRect();
        return {
          name:
            control.getAttribute('aria-label') ??
            control.textContent?.trim() ??
            control.tagName,
          width: bounds.width,
          height: bounds.height,
        };
      }),
    );
  const undersized = touchTargets.filter(
    ({ width, height }) => width < 48 || height < 48,
  );
  expect(undersized).toEqual([]);
});

test('restores the selected map port from the URL', async ({
  page,
}, testInfo) => {
  const isMobile = testInfo.project.name === 'mobile';
  await page.goto(
    isMobile ? '/?screen=map&port=bellwater' : '/?screen=map&port=azurehaven',
  );

  if (isMobile) {
    await expect(
      page.getByRole('button', {
        name: 'Plot route to Nassau',
        exact: true,
      }),
    ).toHaveAttribute('aria-pressed', 'true');
  } else {
    await expect(
      page.getByRole('heading', { name: 'Market comparison: Tortuga' }),
    ).toBeVisible();
  }
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Regional map' }),
  ).toBeVisible();
  if (isMobile) {
    await expect(
      page.getByRole('button', {
        name: 'Plot route to Nassau',
        exact: true,
      }),
    ).toHaveAttribute('aria-pressed', 'true');
  } else {
    await expect(
      page.getByRole('heading', { name: 'Market comparison: Tortuga' }),
    ).toBeVisible();
  }
});
