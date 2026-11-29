import { expect, Locator, Page, test } from '@playwright/test';
import { PaintPage } from './pages/paint.page';
import { imageSize } from './helpers/pixels';

/** The space around the image inside the scrolled viewport (see .tsp-ts-paint__image-padding) */
const IMAGE_PADDING: number = 3;

// Real scrollbars that take up room, like on Windows: headless Chromium hides them by default
test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } });

function scroller(page: Page): Locator {
  return page.locator('tsp-image-scroller');
}

async function hasScrollbars(page: Page): Promise<boolean> {
  return scroller(page).evaluate(
    (element: HTMLElement) => element.scrollWidth > element.clientWidth || element.scrollHeight > element.clientHeight
  );
}

test.describe('viewport', () => {
  test('the blank startup image is as big as fits in the window without scrollbars', async ({ page }) => {
    const paint: PaintPage = new PaintPage(page);
    await paint.goto();
    const viewport = await scroller(page).evaluate((element: HTMLElement) => ({
      width: element.clientWidth,
      height: element.clientHeight,
    }));
    expect(await imageSize(page)).toEqual({
      width: viewport.width - 2 * IMAGE_PADDING,
      height: viewport.height - 2 * IMAGE_PADDING,
    });
    expect(await hasScrollbars(page)).toBe(false);
  });

  for (const deviceScaleFactor of [1.25, 1.5, 1.75]) {
    test.describe(`at device scale ${deviceScaleFactor}`, () => {
      test.use({ deviceScaleFactor });

      test('the startup image fits without scrollbars, although the page zoom is fractional', async ({ page }) => {
        const paint: PaintPage = new PaintPage(page);
        await paint.goto();
        expect(await hasScrollbars(page)).toBe(false);
      });
    });
  }

  test('shrinking a big image takes the scrollbars away again', async ({ page }) => {
    const paint: PaintPage = new PaintPage(page);
    await paint.goto();
    await paint.setImageSize(2000, 1500);
    expect(await hasScrollbars(page)).toBe(true);
    await paint.setImageSize(100, 80);
    await expect.poll(() => hasScrollbars(page)).toBe(false);
  });
});
