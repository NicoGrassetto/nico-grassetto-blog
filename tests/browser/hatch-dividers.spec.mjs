import { test, expect } from '@playwright/test';

test('renders gliding isometric hatch dividers across desktop and mobile without overflow', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/blog/');
  await page.waitForFunction(() =>
    [...document.querySelectorAll('[data-hatch-divider]')]
      .filter((el) => el.getBoundingClientRect().height > 0)
      .every((el) => el.dataset.paused !== undefined),
  );

  const desktopState = await page.evaluate(() => {
    const dividers = [...document.querySelectorAll('[data-hatch-divider]')];
    return dividers.map((el) => {
      const rect = el.getBoundingClientRect();
      const track = el.querySelector('.hatch-track');
      return {
        visible: rect.height > 0,
        width: Math.round(rect.width),
        columnInnerWidth: el.parentElement.clientWidth,
        anim: getComputedStyle(track).animationName,
        paused: el.dataset.paused,
      };
    });
  });

  const visibleDesktop = desktopState.filter((d) => d.visible);
  expect(visibleDesktop).toHaveLength(3);
  for (const item of visibleDesktop) {
    expect(item.width).toBe(item.columnInnerWidth);
    expect(item.anim).toBe('hatch-glide');
    expect(item.paused).toBe('false');
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(150);

  const mobileState = await page.evaluate(() => {
    const dividers = [...document.querySelectorAll('[data-hatch-divider]')];
    return {
      overflow: document.documentElement.scrollWidth > window.innerWidth,
      visibleCount: dividers.filter((el) => el.getBoundingClientRect().height > 0).length,
      pausedCount: dividers.filter((el) => el.dataset.paused === 'true').length,
    };
  });

  expect(mobileState.overflow).toBe(false);
  expect(mobileState.visibleCount).toBe(5);
  expect(mobileState.pausedCount).toBeGreaterThan(0);
});

test('stops hatch animations under prefers-reduced-motion while keeping dividers visible', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/blog/');

  const tracks = await page.evaluate(() =>
    [...document.querySelectorAll('[data-hatch-divider] .hatch-track')].map((el) => ({
      animationName: getComputedStyle(el).animationName,
      height: el.parentElement.getBoundingClientRect().height,
    })),
  );

  expect(tracks.some((t) => t.height > 0)).toBe(true);
  for (const track of tracks) {
    expect(track.animationName).toBe('none');
  }
});

test('toggles dark and light themes via the top-right swatch and persists across reloads', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/blog/');

  const toggle = page.locator('#theme-toggle');
  await expect(toggle).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(toggle).toHaveAttribute('aria-label', 'Switch theme (current: dark)');

  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(toggle).toHaveAttribute('aria-label', 'Switch theme (current: light)');

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('does not change hatch divider appearance on hover', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/blog/');

  const divider = page.locator('[data-hatch-divider]:visible').first();
  const path = divider.locator('.hatch-path').first();
  const readStroke = () => path.evaluate((el) => getComputedStyle(el).stroke);

  const darkBefore = await readStroke();
  await divider.hover();
  await page.waitForTimeout(300);
  expect(await readStroke()).toBe(darkBefore);

  await page.locator('#theme-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.mouse.move(0, 0);

  const lightBefore = await readStroke();
  await divider.hover();
  await page.waitForTimeout(300);
  expect(await readStroke()).toBe(lightBefore);
});
