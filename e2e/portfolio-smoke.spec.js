import { test, expect } from '@playwright/test';

test('homepage loads', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#hero-heading')).toBeVisible();
  await expect(page.locator('#playground')).toHaveCount(0);
  const gamesLink = page.getByRole('link', { name: 'Games', exact: true });
  await expect(page.locator('footer').getByRole('link', { name: 'Games' })).toHaveAttribute('href', '/games');
  await page.getByRole('navigation').getByRole('link', { name: 'Games' }).click();
  await expect(page).toHaveURL(/\/games$/);
  await page.getByRole('link', { name: 'Back to portfolio' }).click();
  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByRole('button', { name: 'Toggle menu' }).click();
  await gamesLink.and(page.locator('#nav-drawer a')).click();
  await expect(page.locator('.g-grid')).toBeVisible();
});

test('404 page loads', async ({ page }) => {
  const res = await page.goto('/this-page-does-not-exist', { waitUntil: 'domcontentloaded' });
  expect(res?.status()).toBe(404);
});

test('archive navigation works on mobile and each award opens', async ({ page, request }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Toggle menu' }).click();
  await page.locator('#nav-drawer').getByRole('link', { name: 'Certificates' }).click();
  await expect(page).toHaveURL(/\/certifications$/);
  await page.reload();
  const awards = page.locator('.award');
  await expect(awards).toHaveCount(27);
  await expect(awards.first().getByRole('heading')).toHaveText('REST API Design');
  const links = await awards.getByRole('link', { name: /^View certificate/ }).evaluateAll(
    anchors => anchors.map(anchor => anchor.href)
  );
  expect(new Set(links).size).toBe(27);
  for (const link of links) {
    const file = await request.get(link);
    expect(file.status()).toBe(200);
    expect(file.headers()['content-type']).toMatch(/application\/pdf|image\/png/);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('link', { name: 'Back to portfolio' }).first().click();
  const cv = await request.get(await page.locator('.hero__actions').getByText('View CV').getAttribute('href'));
  expect(cv.headers()['content-type']).toBe('application/pdf');
  await page.getByRole('link', { name: 'Explore the order transaction' }).click();
  await expect(page).toHaveURL(/\/projects#syncflow$/);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false, reducedMotion: 'reduce' });
  test('featured cards link to their project on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    const slugs = ['syncflow', 'lead-scanner', 'smoking-cessation-clinic'];
    for (const [index, slug] of slugs.entries()) {
      await page.goto('/');
      const card = page.locator('.work-card').nth(index);
      await expect(card.getByRole('link')).toBeVisible();
      await card.getByRole('link').focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL('/projects#' + slug);
      await expect(page.locator('#' + slug)).toBeInViewport();
    }
    await page.goto('/');
    await page.getByRole('link', { name: 'View all projects' }).press('Enter');
    await expect(page).toHaveURL('/projects');
  });

  test('archive and group links work with a keyboard', async ({ page }) => {
    await page.goto('/certifications');
    await page.keyboard.press('Tab');
    await expect(page.getByText('Skip to certificates')).toBeFocused();
    await page.keyboard.press('Enter');
    const group = page.getByRole('navigation', { name: 'Certificate groups' })
      .getByRole('link', { name: 'Design and search' });
    await group.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#design$/);
    await expect(page.locator('.award').last()).toBeVisible();
  });
});

test('projects page links to GitHub and supports previous bookmarks', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Projects' }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.locator('header.site-header a[href="https://github.com/0marii"]')).toHaveAttribute('href', 'https://github.com/0marii');
  await expect(page.locator('main article > h2, .other-projects article > h3')).toHaveText([
    'SyncFlow Order API', 'Lead Scanner', 'Smoking Cessation Clinic', 'Jira Integration API',
    'locked-in', 'TDEC Company Website', 'Wordle Engine',
  ]);
  await expect(page.getByRole('link', { name: 'View Lead Scanner repository' }))
    .toHaveAttribute('href', 'https://github.com/0marii/lead-scanner');
  await page.goto('/#syncflow');
  await expect(page).toHaveURL(/\/projects#syncflow$/);
  await expect(page.getByRole('heading', { name: 'SyncFlow Order API' })).toBeVisible();
});

test('theme follows the system until a manual choice, then persists across pages', async ({page}) => {
  await page.emulateMedia({colorScheme: 'dark'});
  await page.goto('/projects#syncflow');
  const header = page.locator('.site-header');
  const github = 'https://github.com/0marii';
  await expect(header.getByRole('link', {name: 'GitHub'})).toHaveAttribute('href', github);
  await expect(page.locator('footer').getByRole('link', {name: 'GitHub'})).toHaveAttribute('href', github);
  const dark = await header.evaluate(el => getComputedStyle(el).backgroundColor);
  await page.emulateMedia({colorScheme: 'light'});
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(header).not.toHaveCSS('background-color', dark);
  await page.getByRole('button', {name: 'Switch to dark theme'}).click();
  await expect(header).toHaveCSS('background-color', dark);
  await page.goto('/games/wordle');
  await expect(page.getByRole('button', {name: 'Switch to light theme'})).toBeVisible();
  await expect(header).toHaveCSS('background-color', dark);
  await expect(page.locator('footer').getByRole('link', {name: 'GitHub'})).toHaveAttribute('href', github);
  await page.getByRole('button', {name: 'Use device theme'}).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  expect(await page.evaluate(async () => (await document.fonts.load('16px "Space Grotesk"')).length)).toBe(1);
});

test('credential search combines with category and a direct link reveals a hidden award', async ({page}) => {
  await page.goto('/certifications');
  await page.getByLabel('Search certificates').fill('freeacademy');
  await page.getByLabel('Category', {exact:true}).selectOption('engineering');
  await expect(page.locator('.award:visible').first()).toContainText('REST API Design');
  await page.getByLabel('Search certificates').fill('no-such-course');
  await expect(page.getByRole('status')).toHaveText('0 certificates');
  await page.evaluate(() => { location.hash = 'credential-0'; });
  await expect(page.locator('#credential-0')).toBeInViewport();
  await expect(page.locator('.award:visible')).toHaveCount(27);
});

test('genre controls filter visible games and restore the full library', async ({page}) => {
  await page.goto('/games');
  const buttons = page.locator('.library-filters button');
  for (const button of await buttons.all()) {
    await button.click();
    const genre = await button.textContent();
    await expect(button).toHaveAttribute('aria-pressed','true');
    if (genre !== 'All') {
      const visible = page.locator('.g-card:visible');
      expect(await visible.count()).toBeGreaterThan(0);
      expect(await visible.evaluateAll(cards => cards.map(c => c.dataset.genre))).toEqual(Array(await visible.count()).fill(genre));
    }
  }
  await page.getByRole('button',{name:'All',exact:true}).click();
  await expect(page.locator('.g-card:visible')).toHaveCount(13);
});
