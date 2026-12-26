import { expect, test, type Page } from '@playwright/test';

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);
}

test.describe('Touring Atlas E2E & Responsive Verification', () => {
  test('loads the map-first atlas, syncs search and criteria sorting with map plaques, and opens/closes the Inspection Sheet', async ({
    page,
    isMobile,
  }) => {
    const pageErrors: Error[] = [];
    page.on('pageerror', (error) => pageErrors.push(error));

    await page.goto('/');

    // Map-first layout with Buckinghamshire touring map & plaques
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
    await expect(stagPlaque).toHaveAttribute('data-metric', 'overall');

    await assertNoHorizontalOverflow(page);

    // Open mobile bottom sheet if on mobile; on desktop the rail is open by default
    const indexContainer = isMobile
      ? page.getByRole('region', { name: /mobile touring index/i })
      : page.getByRole('complementary', { name: /touring index/i });

    if (isMobile) {
      const expandButton = page.getByRole('button', {
        name: /expand touring index sheet/i,
      });
      await expect(expandButton).toBeVisible();
      await expandButton.click();
    }

    const venueList = indexContainer.getByRole('list', {
      name: /ranked venues/i,
    });
    const listItems = venueList.getByRole('listitem');
    await expect(listItems).toHaveCount(7);
    await expect(listItems.first()).toContainText('#1');
    await expect(listItems.first()).toContainText('The Stag & Huntsman');

    // Criteria sorting updates both the index order and map plaque lens
    await indexContainer
      .getByRole('button', { name: /best parking/i })
      .click();

    await expect(listItems.first()).toContainText('The Polecat Inn');
    await expect(
      mapRegion.getByRole('button', { name: /the polecat inn/i })
    ).toHaveAttribute('data-metric', 'parking');

    const lensStatus = mapRegion.getByRole('status');
    await expect(lensStatus).toContainText(/parking score/i);

    // Reset lens via map status banner on desktop, or sort button on mobile
    if (isMobile) {
      await indexContainer
        .getByRole('button', { name: /best rated/i })
        .click();
    } else {
      await lensStatus.getByRole('button', { name: /^overall$/i }).click();
    }
    await expect(stagPlaque).toHaveAttribute('data-metric', 'overall');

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
    await assertNoHorizontalOverflow(page);

    // Close via Close button and verify dismissal
    await inspectionDialog
      .getByRole('button', { name: /close inspection sheet/i })
      .click();
    await expect(inspectionDialog).toHaveCount(0);

    // Re-open and navigate to the dedicated /reviews/<slug> permalink
    if (isMobile) {
      await page
        .getByRole('button', { name: /expand touring index sheet/i })
        .click();
    }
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
    await assertNoHorizontalOverflow(page);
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
    await assertNoHorizontalOverflow(page);

    // Direct 404 route and invalid review slug both render themed 404
    for (const missingPath of ['/404', '/reviews/not-a-real-venue']) {
      const response = await page.goto(missingPath);
      expect(response?.status()).toBe(404);
      await expect(page.getByText('404')).toBeVisible();
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await assertNoHorizontalOverflow(page);

      await page
        .getByRole('main')
        .getByRole('link', { name: /touring atlas/i })
        .click();
      await page.waitForURL(/\/$/);
    }
  });

  test('supports keyboard navigation and prefers-reduced-motion cleanly', async ({
    page,
    isMobile,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');

    // Tab through primary header navigation and verify focus lands on a link
    const nav = page.getByRole('navigation', { name: /primary navigation/i });
    const charterLink = nav.getByRole('link', { name: /society charter/i });
    await charterLink.focus();
    await expect(charterLink).toBeFocused();

    // Open Inspection Sheet via keyboard Enter and dismiss via Escape
    if (isMobile) {
      const expandButton = page.getByRole('button', {
        name: /expand touring index sheet/i,
      });
      await expandButton.focus();
      await page.keyboard.press('Enter');
    }

    const indexContainer = isMobile
      ? page.getByRole('region', { name: /mobile touring index/i })
      : page.getByRole('complementary', { name: /touring index/i });

    const venueButton = indexContainer.getByRole('button', {
      name: /the crown/i,
    });
    await venueButton.focus();
    await expect(venueButton).toBeFocused();
    await page.keyboard.press('Enter');

    const dialog = page.getByRole('dialog', { name: /the crown/i });
    await expect(dialog).toBeVisible();

    const closeButton = dialog.getByRole('button', {
      name: /close inspection sheet/i,
    });
    await expect(closeButton).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await assertNoHorizontalOverflow(page);
  });
});
