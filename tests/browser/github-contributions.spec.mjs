import { test, expect } from '@playwright/test';

function makeMockContributions() {
  const contributions = [];
  const start = new Date(Date.UTC(2025, 11, 14));
  for (let i = 0; i < 367; i++) {
    const dt = new Date(start.getTime() + i * 86400000);
    const iso = dt.toISOString().slice(0, 10);
    const count = i === 366 ? 19 : i % 5;
    const level = i === 366 ? 4 : i % 5;
    contributions.push({ date: iso, count, level });
  }
  return {
    total: { lastYear: 2048 },
    contributions,
  };
}

test('fetches live GitHub contributions above the photo, aligns flush, and shows tooltips', async ({ page }) => {
  const payload = makeMockContributions();
  let fetchCount = 0;

  await page.route('https://github-contributions-api.jogruber.de/v4/NicoGrassetto?y=last', async (route) => {
    fetchCount++;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify(payload),
    });
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/blog/');

  const widget = page.locator('[data-github-contributions]');
  await expect(widget).toHaveAttribute('data-state', 'live');
  expect(fetchCount).toBe(1);
  await expect(widget.locator('[data-gh-total], .gh-legend, .gh-months, .gh-weekdays')).toHaveCount(0);
  await expect(widget.locator('[data-gh-error]')).toBeHidden();

  const lastCell = widget.locator('.gh-cell[data-date="2026-12-15"]');
  await expect(lastCell).toHaveAttribute('data-level', '4');
  await lastCell.hover();
  const tooltip = widget.locator('[data-gh-tooltip]');
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toHaveText('19 contributions on Dec 15, 2026');

  const geometry = await page.evaluate(() => {
    const graph = document.querySelector('[data-github-contributions]').getBoundingClientRect();
    const photo = document.querySelector('.profile-image-link').getBoundingClientRect();
    const tip = document.querySelector('[data-gh-tooltip]').getBoundingClientRect();
    return {
      abovePhoto: graph.bottom <= photo.top,
      sameLeft: Math.abs(graph.left - photo.left) <= 1,
      sameWidth: Math.abs(graph.width - photo.width) <= 1,
      tooltipInsideFrame: tip.left >= graph.left - 1 && tip.right <= graph.right + 1,
      desktopOverflow: document.documentElement.scrollWidth > window.innerWidth,
    };
  });

  expect(geometry.abovePhoto).toBe(true);
  expect(geometry.sameLeft).toBe(true);
  expect(geometry.sameWidth).toBe(true);
  expect(geometry.tooltipInsideFrame).toBe(true);
  expect(geometry.desktopOverflow).toBe(false);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(100);
  const mobileLayout = await page.evaluate(() => {
    const graph = document.querySelector('[data-github-contributions]').getBoundingClientRect();
    const toggle = document.querySelector('#theme-toggle').getBoundingClientRect();
    return {
      overflow: document.documentElement.scrollWidth > window.innerWidth,
      clearsThemeToggle: graph.top >= toggle.bottom,
    };
  });
  expect(mobileLayout.overflow).toBe(false);
  expect(mobileLayout.clearsThemeToggle).toBe(true);
});

test('keeps build-time snapshot intact if the live GitHub API fails', async ({ page }) => {
  await page.route('https://github-contributions-api.jogruber.de/v4/NicoGrassetto?y=last', (route) =>
    route.abort('failed'),
  );

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/blog/');

  const widget = page.locator('[data-github-contributions]');
  const hasSnapshot = await widget.getAttribute('data-has-snapshot');
  if (hasSnapshot === 'true') {
    await expect(widget.locator('[data-gh-error]')).toBeHidden();
    expect(await widget.locator('.gh-cell[data-date]').count()).toBeGreaterThan(360);
  } else {
    await expect(widget).toHaveAttribute('data-state', 'error');
    await expect(widget.locator('[data-gh-error]')).toBeVisible();
  }
});
