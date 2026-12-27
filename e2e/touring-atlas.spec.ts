import { expect, test, type Locator, type Page } from '@playwright/test';

function getIndexContainer(page: Page, isMobile: boolean): Locator {
  return isMobile
    ? page.getByRole('region', { name: /mobile touring index/i })
    : page.getByRole('complementary', { name: /touring index/i });
}

async function openMobileIndexIfNeeded(page: Page, isMobile: boolean) {
  if (!isMobile) {
    return;
  }
  const expandButton = page.getByRole('button', {
    name: /expand touring index sheet/i,
  });
  await expect(expandButton).toBeVisible();
  await expandButton.click();
}

async function assertNoOverflowOrClipping(page: Page) {
  const layoutIssues = await page.evaluate(() => {
    const issues: string[] = [];
    const viewportWidth = document.documentElement.clientWidth;

    if (document.documentElement.scrollWidth > viewportWidth) {
      issues.push(
        `Document horizontal overflow: scrollWidth=${document.documentElement.scrollWidth} > clientWidth=${viewportWidth}`
      );
    }

    const headings = document.querySelectorAll('h1, h2');
    for (const heading of headings) {
      const style = window.getComputedStyle(heading);
      if (style.display === 'none' || style.visibility === 'hidden') {
        continue;
      }
      const rect = heading.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        continue;
      }
      if (rect.right > viewportWidth + 1) {
        issues.push(
          `Heading "${heading.textContent?.trim()}" overflows viewport (${Math.round(rect.right)} > ${viewportWidth})`
        );
      }
      if (heading.scrollWidth > heading.clientWidth + 1) {
        issues.push(
          `Heading "${heading.textContent?.trim()}" is horizontally clipped (${heading.scrollWidth} > ${heading.clientWidth})`
        );
      }
    }

    return issues;
  });

  expect(layoutIssues).toEqual([]);
}

async function tabUntilFocused(
  page: Page,
  target: Locator,
  maxTabs = 40
): Promise<boolean> {
  for (let i = 0; i < maxTabs; i += 1) {
    await page.keyboard.press('Tab');
    if (await target.evaluate((el) => el === document.activeElement)) {
      return true;
    }
  }
  return false;
}

async function openVenueSheetFromIndex(
  page: Page,
  isMobile: boolean,
  venueName: RegExp
): Promise<Locator> {
  const indexContainer = getIndexContainer(page, isMobile);
  await openMobileIndexIfNeeded(page, isMobile);
  await indexContainer.getByRole('button', { name: venueName }).click();
  const dialog = page.getByRole('dialog', { name: venueName });
  await expect(dialog).toBeVisible();
  return dialog;
}

test.describe('Touring Atlas E2E & Responsive Verification', () => {
  test('loads the map-first atlas, syncs search and criteria sorting with map plaques, and opens/closes the Inspection Sheet', async ({
    page,
    isMobile,
  }) => {
    const pageErrors: Error[] = [];
    page.on('pageerror', (error) => pageErrors.push(error));

    await page.goto('/');

    // Map-first layout with Buckinghamshire touring map & visible rating plaques
    const mapRegion = page.getByRole('region', {
      name: /buckinghamshire touring map/i,
    });
    await expect(mapRegion).toBeVisible();
    await expect(
      page.getByRole('heading', { level: 1, name: /bangers and mash/i })
    ).toBeVisible();

    const stagPlaque = mapRegion.getByRole('button', {
      name: /the stag & huntsman/i,
    });
    await expect(stagPlaque).toBeVisible();
    await expect(stagPlaque).toContainText('9.2');

    await assertNoOverflowOrClipping(page);

    const indexContainer = getIndexContainer(page, isMobile);
    await openMobileIndexIfNeeded(page, isMobile);

    const venueList = indexContainer.getByRole('list', {
      name: /ranked venues/i,
    });
    const listItems = venueList.getByRole('listitem');
    await expect(listItems).toHaveCount(7);
    await expect(listItems.first()).toContainText('#1');
    await expect(listItems.first()).toContainText('The Stag & Huntsman');

    // Criteria sorting reorders the index and switches map plaques to the Parking score
    await indexContainer
      .getByRole('button', { name: /best parking/i })
      .click();

    await expect(listItems.first()).toContainText('The Polecat Inn');
    const polecatPlaque = mapRegion.getByRole('button', {
      name: /the polecat inn, parking score 9\.0 out of 10/i,
    });
    await expect(polecatPlaque).toContainText('Prk');
    await expect(polecatPlaque).toContainText('9.0');
    await expect(stagPlaque).toContainText('8.5');

    const lensStatus = mapRegion.getByRole('status');
    await expect(lensStatus).toContainText(/parking score/i);

    // Reset lens back to Overall Rating and verify plaque score reverts
    if (isMobile) {
      await indexContainer
        .getByRole('button', { name: /best rated/i })
        .click();
    } else {
      await lensStatus.getByRole('button', { name: /^overall$/i }).click();
    }
    await expect(stagPlaque).toContainText('9.2');

    // Live search filters both index and map plaques, with clean empty-state recovery
    const searchInput = indexContainer.getByRole('searchbox', {
      name: /search venues by name/i,
    });
    await searchInput.fill('polecat');
    await expect(listItems).toHaveCount(1);
    await expect(listItems.first()).toContainText('The Polecat Inn');
    await expect(stagPlaque).toHaveCount(0);

    await searchInput.fill('nonexistent tavern');
    await expect(
      indexContainer.getByText(/no venues match/i)
    ).toBeVisible();
    await indexContainer
      .getByRole('button', { name: /clear search/i })
      .first()
      .click();
    await expect(listItems).toHaveCount(7);

    // Selecting a Venue opens the Inspection Sheet and links to /reviews/<slug>
    await indexContainer
      .getByRole('button', { name: /the stag & huntsman/i })
      .click();

    const inspectionDialog = page.getByRole('dialog', {
      name: /the stag & huntsman/i,
    });
    await expect(inspectionDialog).toBeVisible();
    await expect(inspectionDialog).toContainText(/rank #1 of 7/i);
    await expect(inspectionDialog).toContainText(/9\.2/);
    await expect(inspectionDialog).toContainText(
      /Tucked in the Hambleden valley/i
    );
    await assertNoOverflowOrClipping(page);

    // Close via Close button and verify dismissal
    await inspectionDialog
      .getByRole('button', { name: /close inspection sheet/i })
      .click();
    await expect(inspectionDialog).toHaveCount(0);

    // Re-open and navigate to the dedicated /reviews/<slug> permalink
    await openMobileIndexIfNeeded(page, isMobile);
    await indexContainer
      .getByRole('button', { name: /the stag & huntsman/i })
      .click();
    await expect(inspectionDialog).toBeVisible();

    await inspectionDialog
      .getByRole('link', { name: /open full review/i })
      .click();
    await page.waitForURL('**/reviews/the-stag-and-huntsman');

    await expect(page).toHaveTitle(/The Stag & Huntsman/i);
    await expect(
      page.getByRole('heading', { level: 1, name: /the stag & huntsman/i })
    ).toBeVisible();
    await expect(
      page.getByText(/Tucked in the Hambleden valley/i)
    ).toBeVisible();
    await assertNoOverflowOrClipping(page);
    expect(pageErrors).toEqual([]);
  });

  test('renders the Society Charter (/about) with Ledger Readership and themed 404 routes cleanly across viewports', async ({
    page,
  }) => {
    await page.goto('/about');

    await expect(page).toHaveTitle(/Society Charter — Bangers and Mash/i);
    await expect(
      page.getByRole('heading', { level: 1, name: /society charter/i })
    ).toBeVisible();
    await expect(
      page.getByRole('region', { name: /criteria scores/i })
    ).toBeVisible();

    // Ledger Readership colophon section
    const readershipSection = page.getByRole('region', {
      name: /ledger readership/i,
    });
    await expect(readershipSection).toBeVisible();
    await expect(readershipSection.getByText(/last 30 days/i)).toBeVisible();
    await expect(readershipSection.getByText('1,248')).toBeVisible();
    await expect(readershipSection.getByText('3,892')).toBeVisible();

    const reviewsList = readershipSection.getByRole('list', {
      name: /most-read reviews/i,
    });
    await expect(reviewsList.getByRole('listitem')).toHaveCount(5);

    const countriesList = readershipSection.getByRole('list', {
      name: /where readers visit from/i,
    });
    await expect(countriesList.getByRole('listitem')).toHaveCount(6);
    await expect(countriesList.getByText('United Kingdom')).toBeVisible();
    await expect(countriesList.getByText(/elsewhere/i)).toBeVisible();

    await assertNoOverflowOrClipping(page);

    // Top 5 Most-Read Review links navigate to /reviews/<slug>
    await reviewsList
      .getByRole('link', { name: /the stag & huntsman/i })
      .click();
    await page.waitForURL('**/reviews/the-stag-and-huntsman');
    await expect(
      page.getByRole('heading', { level: 1, name: /the stag & huntsman/i })
    ).toBeVisible();
    await assertNoOverflowOrClipping(page);

    // Direct 404 route and invalid review slug both render themed 404
    for (const missingPath of ['/404', '/reviews/not-a-real-venue']) {
      const response = await page.goto(missingPath);
      expect(response?.status()).toBe(404);
      await expect(page.getByText('404')).toBeVisible();
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await assertNoOverflowOrClipping(page);

      await page
        .getByRole('main')
        .getByRole('link', { name: /touring atlas/i })
        .click();
      await page.waitForURL(/\/$/);
    }
  });

  test('supports real Tab keyboard navigation and respects prefers-reduced-motion', async ({
    page,
    isMobile,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');

    const reducedMotionActive = await page.evaluate(
      () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
    expect(reducedMotionActive).toBe(true);

    // Traverse with real Tab presses to reach primary navigation
    const nav = page.getByRole('navigation', { name: /primary navigation/i });
    const charterLink = nav.getByRole('link', { name: /society charter/i });
    expect(await tabUntilFocused(page, charterLink, 20)).toBe(true);

    // Reach the Touring Index search input via Tab (expanding mobile sheet via keyboard first)
    if (isMobile) {
      const expandButton = page.getByRole('button', {
        name: /expand touring index sheet/i,
      });
      expect(await tabUntilFocused(page, expandButton, 25)).toBe(true);
      await page.keyboard.press('Enter');
    }

    const indexContainer = getIndexContainer(page, isMobile);
    const searchInput = indexContainer.getByRole('searchbox', {
      name: /search venues by name/i,
    });
    expect(await tabUntilFocused(page, searchInput, 25)).toBe(true);

    // Continue Tabbing to reach a Venue button and open the Inspection Sheet with Enter
    const firstVenueButton = indexContainer
      .getByRole('list', { name: /ranked venues/i })
      .getByRole('button')
      .first();
    expect(await tabUntilFocused(page, firstVenueButton, 25)).toBe(true);
    await page.keyboard.press('Enter');

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    // Under prefers-reduced-motion, the Inspection Sheet fades without slide transforms
    const dialogTransform = await dialog.evaluate(
      (el) => window.getComputedStyle(el).transform
    );
    expect(dialogTransform).toBe('none');

    const closeButton = dialog.getByRole('button', {
      name: /close inspection sheet/i,
    });
    await expect(closeButton).toBeFocused();

    // Escape dismisses the sheet and returns focus cleanly
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    if (!isMobile) {
      await expect(firstVenueButton).toBeFocused();
    }
    await assertNoOverflowOrClipping(page);
  });

  test('keeps map zoom, attribution, and Fit county controls unobstructed, renders single-line criteria lens and upgraded bars, and supports mobile sheet dismissal', async ({
    page,
    isMobile,
  }) => {
    const pageErrors: Error[] = [];
    page.on('pageerror', (error) => pageErrors.push(error));

    await page.goto('/');

    const mapRegion = page.getByRole('region', {
      name: /buckinghamshire touring map/i,
    });
    const zoomIn = mapRegion.locator('.maplibregl-ctrl-zoom-in');
    const zoomOut = mapRegion.locator('.maplibregl-ctrl-zoom-out');
    const attribution = mapRegion.locator('.maplibregl-ctrl-attrib');
    const fitCountyButton = mapRegion.getByRole('button', {
      name: /fit county/i,
    });

    await expect(zoomIn).toBeVisible();
    await expect(zoomOut).toBeVisible();
    await expect(attribution).toBeVisible();
    await expect(fitCountyButton).toBeVisible();

    // On mobile, zoom, attribution, and Fit county sit cleanly above the collapsed Touring Index bottom sheet
    if (isMobile) {
      const mobileSheet = getIndexContainer(page, true);
      const [zoomOutBox, attribBox, fitBox, sheetBox] = await Promise.all([
        zoomOut.boundingBox(),
        attribution.boundingBox(),
        fitCountyButton.boundingBox(),
        mobileSheet.boundingBox(),
      ]);
      expect(zoomOutBox).not.toBeNull();
      expect(attribBox).not.toBeNull();
      expect(fitBox).not.toBeNull();
      expect(sheetBox).not.toBeNull();
      expect(zoomOutBox!.y + zoomOutBox!.height).toBeLessThanOrEqual(
        sheetBox!.y + 2
      );
      expect(attribBox!.y + attribBox!.height).toBeLessThanOrEqual(
        sheetBox!.y + 2
      );
      expect(fitBox!.y + fitBox!.height).toBeLessThanOrEqual(sheetBox!.y + 2);
    }

    // Single-line criteria lens layout inside Touring Index
    const indexContainer = getIndexContainer(page, isMobile);
    await openMobileIndexIfNeeded(page, isMobile);

    const criteriaLabels = [
      /^best fare$/i,
      /^best ambience$/i,
      /^best service$/i,
      /^best parking$/i,
    ];
    const criteriaBoxes = await Promise.all(
      criteriaLabels.map(async (label) => {
        const button = indexContainer.getByRole('button', { name: label });
        await expect(button).toBeVisible();
        const box = await button.boundingBox();
        expect(box).not.toBeNull();
        return box!;
      })
    );
    const buttonTops = criteriaBoxes.map((box) => Math.round(box.y));
    expect(Math.max(...buttonTops) - Math.min(...buttonTops)).toBeLessThanOrEqual(
      2
    );
    await assertNoOverflowOrClipping(page);

    // Open Inspection Sheet for The Stag & Huntsman
    await indexContainer
      .getByRole('button', { name: /the stag & huntsman/i })
      .click();
    const dialog = page.getByRole('dialog', { name: /the stag & huntsman/i });
    await expect(dialog).toBeVisible();

    // Compact no-photo fallback banner does not repeat Venue name/subHeading text
    const fallbackBanner = dialog.getByRole('img', {
      name: /illustrated venue sign for the stag & huntsman/i,
    });
    await expect(fallbackBanner).toBeVisible();
    await expect(fallbackBanner).toHaveText('');

    // Upgraded Criteria Scores bar charts: shared left baseline, tier data, benchmark ticks
    const barTrackLefts = await dialog
      .locator('[data-criteria-bar]')
      .evaluateAll((bars) =>
        bars.map((bar) => Math.round(bar.getBoundingClientRect().left))
      );
    expect(barTrackLefts).toHaveLength(4);
    expect(
      Math.max(...barTrackLefts) - Math.min(...barTrackLefts)
    ).toBeLessThanOrEqual(1);
    await expect(dialog.locator('[data-benchmark-tick]')).toHaveCount(4);
    await expect(dialog.locator('[data-criteria-bar="fare"]')).toHaveAttribute(
      'data-tier',
      'top'
    );

    // On desktop, zoom, attribution, and Fit county shift clear of the open Inspection Sheet
    if (!isMobile) {
      await expect
        .poll(async () => {
          const [zoomBox, attribBox, fitBox, dialogBox] = await Promise.all([
            zoomIn.boundingBox(),
            attribution.boundingBox(),
            fitCountyButton.boundingBox(),
            dialog.boundingBox(),
          ]);
          if (!zoomBox || !attribBox || !fitBox || !dialogBox) {
            return false;
          }
          return (
            zoomBox.x + zoomBox.width <= dialogBox.x &&
            attribBox.x + attribBox.width <= dialogBox.x &&
            fitBox.x + fitBox.width <= dialogBox.x
          );
        })
        .toBe(true);

      await fitCountyButton.click();
    }

    // On mobile, verify both backdrop tap dismissal and swipe-down handle dismissal
    if (isMobile) {
      await page.getByTestId('inspection-sheet-backdrop').click({
        position: { x: 20, y: 20 },
      });
      await expect(dialog).toHaveCount(0);

      await openVenueSheetFromIndex(page, true, /the stag & huntsman/i);

      const dragHandle = page.getByTestId('inspection-sheet-drag-handle');
      const handleBox = await dragHandle.boundingBox();
      expect(handleBox).not.toBeNull();
      const startX = handleBox!.x + handleBox!.width / 2;
      const startY = handleBox!.y + handleBox!.height / 2;
      await page.mouse.move(startX, startY);
      await page.mouse.down();
      await page.mouse.move(startX, startY + 140, { steps: 8 });
      await page.mouse.up();
      await expect(dialog).toHaveCount(0);
    }

    await assertNoOverflowOrClipping(page);
    expect(pageErrors).toEqual([]);
  });

  test('supports town search and Atlas ↔ Review permalink round-trip state restoration', async ({
    page,
    isMobile,
  }) => {
    const pageErrors: Error[] = [];
    page.on('pageerror', (error) => pageErrors.push(error));

    await page.goto('/');

    const indexContainer = getIndexContainer(page, isMobile);
    await openMobileIndexIfNeeded(page, isMobile);

    // Location-aware search finds Venues by town
    const searchInput = indexContainer.getByRole('searchbox', {
      name: /search venues by name or town/i,
    });
    await searchInput.fill('Marlow');
    const venueList = indexContainer.getByRole('list', {
      name: /ranked venues/i,
    });
    await expect(venueList.getByRole('listitem')).toHaveCount(1);
    await expect(venueList.getByRole('listitem').first()).toContainText(
      'The Two Brewers'
    );
    await indexContainer.getByRole('button', { name: /clear search/i }).click();
    await expect(venueList.getByRole('listitem')).toHaveCount(7);

    // Selecting a Venue syncs URL state and links to its Review permalink
    await indexContainer
      .getByRole('button', { name: /the stag & huntsman/i })
      .click();
    await expect(page).toHaveURL(/\?venue=the-stag-and-huntsman$/);

    const dialog = page.getByRole('dialog', { name: /the stag & huntsman/i });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('link', { name: /open full review/i }).click();
    await page.waitForURL('**/reviews/the-stag-and-huntsman');
    await expect(
      page.getByRole('button', { name: /copy link/i })
    ).toBeVisible();
    await assertNoOverflowOrClipping(page);

    // Step to the Next ranked Venue and round-trip back to the Atlas focused on it
    const adjacentNav = page.getByRole('navigation', {
      name: /adjacent ranked venues/i,
    });
    await adjacentNav.getByRole('link', { name: /next/i }).click();
    await page.waitForURL('**/reviews/the-crown');
    await expect(
      page.getByRole('heading', { level: 1, name: /the crown/i })
    ).toBeVisible();
    await assertNoOverflowOrClipping(page);

    await page.getByRole('link', { name: /view on touring atlas/i }).click();
    await page.waitForURL('**/?venue=the-crown');
    await expect(
      page.getByRole('dialog', { name: /the crown/i })
    ).toBeVisible();
    await assertNoOverflowOrClipping(page);

    expect(pageErrors).toEqual([]);
  });
});
