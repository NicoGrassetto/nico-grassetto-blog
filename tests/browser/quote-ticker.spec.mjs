import { test, expect } from '@playwright/test';

for (const width of [1600, 740, 390]) {
  test(`matches the reference speed with serif type and supports hover and focus at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: width === 1600 ? 'dark' : 'light' });
    await page.goto('/blog/');

    const ticker = page.locator('[data-quote-ticker]');
    const track = ticker.locator('.quote-track');
    await expect(ticker).toHaveAttribute('data-ready', 'true');
    await expect(ticker.getByRole('button')).toHaveCount(0);
    await expect(ticker.getByRole('heading')).toHaveCount(0);
    await ticker.scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);
    await expect.poll(() => track.evaluate((el) => getComputedStyle(el).animationDuration)).not.toBe('0s');

    const geometry = await track.evaluate((el) => ({
      track: el.getBoundingClientRect().width,
      group: el.firstElementChild.getBoundingClientRect().width,
      window: el.parentElement.clientWidth,
    }));
    expect(geometry.track).toBeCloseTo(geometry.group * 2, 1);
    expect(geometry.group).toBeGreaterThanOrEqual(geometry.window);
    const spacing = await ticker.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return {
        inset: rect.left - el.parentElement.getBoundingClientRect().left,
        width: rect.width,
        columnWidth: el.parentElement.clientWidth,
        above: rect.top - el.parentElement.querySelector('.quote-divider-before').getBoundingClientRect().bottom,
        below: el.parentElement.querySelector('.quote-divider-after').getBoundingClientRect().top - rect.bottom,
      };
    });
    expect(spacing.inset).toBeCloseTo(0, 1);
    expect(spacing.width).toBeCloseTo(spacing.columnWidth, 1);
    expect(spacing.above).toBeCloseTo(8, 1);
    expect(spacing.below).toBeCloseTo(8, 1);
    const appearance = await ticker.locator('.quote').first().evaluate((el) => ({
      font: getComputedStyle(el).fontFamily,
      size: parseFloat(getComputedStyle(el).fontSize),
      bodySize: parseFloat(getComputedStyle(document.body).fontSize),
    }));
    expect(appearance.font).toContain('Georgia');
    expect(appearance.size).toBeGreaterThan(appearance.bodySize);
    const distance = await track.evaluate((el) => {
      const animation = el.getAnimations()[0];
      animation.pause();
      animation.currentTime = 1000;
      const start = new DOMMatrix(getComputedStyle(el).transform).m41;
      animation.currentTime = 2000;
      const end = new DOMMatrix(getComputedStyle(el).transform).m41;
      animation.play();
      return start - end;
    });
    expect(distance).toBeCloseTo(103.4, 1);
    const transform = await track.evaluate((el) => getComputedStyle(el).transform);
    await expect.poll(() => track.evaluate((el) => getComputedStyle(el).transform)).not.toBe(transform);

    await ticker.hover();
    expect(await track.evaluate((el) => getComputedStyle(el).animationPlayState)).toBe('running');
    const hoverTransform = await track.evaluate((el) => getComputedStyle(el).transform);
    await page.waitForTimeout(250);
    expect(await track.evaluate((el) => getComputedStyle(el).transform)).not.toBe(hoverTransform);
    await page.mouse.move(0, 0);
    await ticker.focus();
    expect(await track.evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
    expect(await ticker.locator('.quote-group[aria-hidden="true"]').isVisible()).toBe(false);
    const quote = ticker.locator('.quote-group:not([aria-hidden])');
    await expect(quote).toContainText('The enemy of art is the absence of limitations.');
    await expect(quote).toContainText('Orson Welles');
    await expect(quote).toContainText('The most beautiful emotions are those which you are not able to explain.');
    await expect(quote).toContainText('Charles Baudelaire');
    await expect(quote).toContainText('Make it work, make it right, make it fast.');
    await expect(quote).toContainText('Kent Beck');
    await expect(quote).toContainText("Don't be afraid of perfection. You will never attain it!");
    await expect(quote).toContainText('Salvador Dalí');
    expect(await quote.evaluate((el) => el.scrollWidth <= el.parentElement.clientWidth)).toBe(true);

    await ticker.evaluate((el) => el.blur());
    await expect.poll(() => track.evaluate((el) => getComputedStyle(el).animationDuration)).not.toBe('0s');
    expect(await track.evaluate((el) => getComputedStyle(el).animationPlayState)).toBe('running');
    if (width < 768) {
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
  });
}

test('shows the full quote without motion when reduced motion is preferred', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/blog/');

  const ticker = page.locator('[data-quote-ticker]');
  await ticker.scrollIntoViewIfNeeded();
  await expect(ticker.getByRole('button')).toHaveCount(0);
  await expect(ticker.locator('.quote-group[aria-hidden="true"]')).toBeHidden();
  expect(await ticker.locator('.quote-track').evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
  expect(await ticker.locator('.quote-track').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await expect(ticker.getByRole('blockquote')).toHaveCount(4);
  await expect(ticker.getByRole('blockquote').first()).toContainText('The enemy of art is the absence of limitations.');
  await expect(ticker.getByRole('blockquote').nth(1)).toContainText('The most beautiful emotions are those which you are not able to explain.');
  await expect(ticker.getByRole('blockquote').nth(2)).toContainText('Make it work, make it right, make it fast.');
  await expect(ticker.getByRole('blockquote').last()).toContainText("Don't be afraid of perfection. You will never attain it!");
  await expect(ticker.locator('.quote-group:not([aria-hidden]) cite').last()).toHaveText('Salvador Dalí');
});

test('keeps a readable quote and attribution when JavaScript is disabled', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto('/blog/');

  const ticker = page.locator('[data-quote-ticker]');
  await ticker.scrollIntoViewIfNeeded();
  await expect(ticker.getByRole('blockquote')).toHaveCount(4);
  await expect(ticker.getByRole('blockquote').first()).toContainText('The enemy of art is the absence of limitations.');
  await expect(ticker.getByRole('blockquote').nth(1)).toContainText('The most beautiful emotions are those which you are not able to explain.');
  await expect(ticker.getByRole('blockquote').nth(2)).toContainText('Make it work, make it right, make it fast.');
  await expect(ticker.getByRole('blockquote').last()).toContainText("Don't be afraid of perfection. You will never attain it!");
  await expect(ticker.locator('cite').first()).toHaveText('Orson Welles');
  await expect(ticker.locator('.quote-group:not([aria-hidden]) cite').nth(1)).toHaveText('Charles Baudelaire');
  await expect(ticker.locator('.quote-group:not([aria-hidden]) cite').nth(2)).toHaveText('Kent Beck');
  await expect(ticker.locator('.quote-group:not([aria-hidden]) cite').last()).toHaveText('Salvador Dalí');
  await expect(ticker.getByRole('button')).toHaveCount(0);
  expect(await ticker.locator('.quote-track').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await context.close();
});
