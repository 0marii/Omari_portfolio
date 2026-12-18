import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const catalog = JSON.parse(readFileSync('games/catalog.json', 'utf8'));
const play = {
  async wordle(page) {
    await expect(page.locator('#keyboard button')).toHaveCount(28);
    await page.keyboard.type('apple');
    await page.keyboard.press('Enter');
    await expect(page.locator('.scoreboard-letter.correct, .scoreboard-letter.close, .scoreboard-letter.wrong')).toHaveCount(5);
  },
  async snake(page) {
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => page.evaluate(() => direction.y)).toBe(1);
  },
  async tetris(page) {
    await page.keyboard.press('Space');
    await expect.poll(() => page.evaluate(() => board.flat().filter(Boolean).length)).toBe(4);
  },
  async flappy(page) {
    await page.locator('canvas').click();
    await expect.poll(() => page.evaluate(() => state)).toBe('playing');
  },
  async tower(page) {
    await page.keyboard.press('Enter');
    await expect(page.locator('#hudFloors')).toHaveText('1');
  },
  async '2048'(page) {
    const initial = await page.locator('#board').innerText();
    for (const key of ['ArrowLeft', 'ArrowRight']) await page.keyboard.press(key);
    await expect(page.locator('#board')).not.toHaveText(initial);
  },
  async memory(page) {
    await page.locator('.card').nth(0).click();
    await expect(page.locator('.card.flipped')).toHaveCount(1);
    await page.locator('.card').nth(1).click();
    await expect(page.locator('#hudMoves')).toHaveText('1');
  },
  async tictactoe(page) {
    await page.locator('.cell').first().click();
    await expect(page.locator('.cell:disabled')).toHaveCount(2);
  },
  async connect4(page) {
    await page.locator('.c4-col').first().click();
    await expect(page.locator('.cell.player')).toHaveCount(1);
    await expect(page.locator('.cell.ai')).toHaveCount(1);
  },
  async space(page) {
    await expect.poll(() => page.evaluate(() => Object.values(sprites).every(img => img.naturalWidth > 0))).toBe(true);
    const rect = await page.locator('canvas').boundingBox();
    await page.mouse.move(rect.x + rect.width * .2, rect.y + rect.height * .8);
    await page.mouse.down();
    await expect.poll(() => page.evaluate(() => player.x < W / 3 && bullets.length > 0)).toBe(true);
    await page.mouse.up();
  },
  async whack(page) {
    await page.locator('.hole.up').click();
    await expect(page.locator('#hudScore')).toHaveText('1');
  },
  async pong(page) {
    const rect = await page.locator('canvas').boundingBox();
    await page.mouse.move(rect.x + 20, rect.y + 15);
    await expect.poll(() => page.evaluate(() => paddle.y)).toBe(0);
  },
  async 'dice-wars'(page) {
    await page.clock.install();
    for (let i = 0; i < 5; i++) {
      await page.locator('canvas').click();
      await page.clock.runFor(800);
      if (await page.locator('#overlay').isVisible()) break;
    }
    await expect(page.locator('#overlay')).toBeVisible();
    await page.locator('#againBtn').click();
    await expect(page.locator('#overlay')).toBeHidden();
    await expect(page.locator('#startScreen')).toBeHidden();
  }
};

for (const width of [360, 1024]) {
  test.describe(width + 'px viewport', () => {
    test.use({ viewport: {width, height: 800} });
    for (const {slug} of catalog) {
      test('plays ' + slug, async ({page}) => {
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.route(/^https:\/\//, route => route.abort());
        await page.goto('/games/' + slug, {waitUntil: 'domcontentloaded'});
        await page.keyboard.press('Shift');
        const start = page.locator('#startBtn');
        if (await start.count()) {
          await start.click();
          await expect(page.locator('#startScreen')).toBeHidden();
        }
        await play[slug](page);
        expect(errors).toEqual([]);
      });
    }
  });
}

test('catalog links to every playable game', async ({page}) => {
  await page.goto('/games/', {waitUntil: 'domcontentloaded'});
  await expect(page.locator('.g-grid .g-card')).toHaveCount(catalog.length);
  for (const {slug} of catalog) await expect(page.locator('.g-card[href="/games/' + slug + '"]')).toBeVisible();
});

test.describe('touchscreen controls', () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 780 } });

  test('Space Shooter fires, scores and restarts', async ({page, context}) => {
    await page.route(/^https:\/\//, route => route.abort());
    await page.clock.install();
    await page.goto('/games/space');
    await page.locator('#startBtn').tap();
    const canvas = page.locator('canvas');
    const rect = await canvas.boundingBox();
    const client = await context.newCDPSession(page);
    const touch = {x: rect.x + rect.width / 4, y: rect.y + rect.height * .8};
    await client.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [touch]});
    // Place one raider on the firing line so hit detection is reproducible.
    await page.evaluate(() => {
      enemies = [{x: player.x, y: player.y - 100, w: 44, h: 37, vy: 0}];
    });
    await page.clock.runFor(250);
    await expect(page.locator('#hudScore')).toHaveText('10');
    await client.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    await page.evaluate(() => { enemies = [{...player, vy: 0}]; });
    await page.clock.runFor(80);
    await expect(page.locator('#overlay')).toBeVisible();
    await page.locator('#againBtn').tap();
    await expect(page.locator('#hudScore')).toHaveText('0');
    await expect(page.locator('#hudBest')).toHaveText('10');
    await expect(page.locator('#overlay')).toBeHidden();
  });
});

test('Word Masters validates guesses and scores repeated letters against the daily word', async ({page}) => {
  await page.route('https://words.dev-apis.com/word-of-the-day', route =>
    route.fulfill({json: {word: 'apple'}}));
  await page.route('https://words.dev-apis.com/validate-word', route => {
    const {word} = route.request().postDataJSON();
    return route.fulfill({json: {validWord: ['ALLEY', 'APPLE'].includes(word)}});
  });
  await page.goto('/games/wordle');
  await expect(page.locator('#keyboard button')).toHaveCount(28);
  await page.keyboard.type('xxxxx');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toContainText('Unknown word');
  for (let i = 0; i < 5; i++) await page.keyboard.press('Backspace');
  for (const key of 'ALLEY') await page.getByRole('button', {name: key, exact: true}).click();
  await page.getByRole('button', {name: 'Enter', exact: true}).click();
  await expect(page.locator('#letter-1')).toHaveClass(/close/);
  await expect(page.locator('#letter-2')).toHaveClass(/wrong/);
  await page.getByRole('button', {name: 'A', exact: true}).click();
  await page.keyboard.type('PPLX');
  await page.keyboard.press('Backspace');
  await page.keyboard.type('E');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toHaveText('You win!');
  await page.getByRole('button', {name: 'Play again'}).click();
  await expect(page.locator('#letter-0')).toBeEmpty();
});
