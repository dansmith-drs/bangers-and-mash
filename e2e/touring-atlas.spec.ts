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

  test('renders the Society Charter (/about) and themed 404 routes cleanly across viewports', async ({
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
});
