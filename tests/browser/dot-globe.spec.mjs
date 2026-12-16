import { test, expect } from '@playwright/test';

async function scrollColumn2ToGlobe(page) {
	await page.evaluate(() => {
		const col2 = document.querySelectorAll('.column')[1];
		if (col2) col2.scrollTop = col2.scrollHeight;
	});
	await page.locator('[data-dot-globe]').scrollIntoViewIfNeeded();
}

test('renders full-column-width dotted globe in column 2, supports drag rotation and Brussels recenter', async ({ page }) => {
	const pageErrors = [];
	page.on('pageerror', (err) => pageErrors.push(err.message));

	await page.emulateMedia({ colorScheme: 'dark' });
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto('/blog/');
	await scrollColumn2ToGlobe(page);

	const globe = page.locator('[data-dot-globe]');
	await expect(globe).toHaveAttribute('data-state', 'ready', { timeout: 15_000 });

	const geometry = await page.evaluate(() => {
		const el = document.querySelector('[data-dot-globe]');
		const stage = el.querySelector('[data-globe-stage]');
		const col2 = document.querySelectorAll('.column')[1];
		return {
			globeWidth: Math.round(el.getBoundingClientRect().width),
			stageWidth: Math.round(stage.getBoundingClientRect().width),
			stageHeight: Math.round(stage.getBoundingClientRect().height),
			col2InnerWidth: col2.clientWidth,
			overflow: document.documentElement.scrollWidth > window.innerWidth,
			utc: el.querySelector('[data-globe-utc]').textContent,
		};
	});

	expect(geometry.globeWidth).toBe(geometry.col2InnerWidth);
	expect(geometry.stageWidth).toBe(geometry.col2InnerWidth);
	expect(Math.abs(geometry.stageHeight - geometry.stageWidth)).toBeLessThanOrEqual(1);
	expect(geometry.overflow).toBe(false);
	expect(geometry.utc).toMatch(/^\d{2}:\d{2} UTC$/);

	const beforeLon = Number(await globe.getAttribute('data-lon'));
	const stageBox = await page.locator('[data-globe-stage]').boundingBox();
	const cx = stageBox.x + stageBox.width / 2;
	const cy = stageBox.y + stageBox.height / 2;

	await page.mouse.move(cx, cy);
	await page.mouse.down();
	await page.mouse.move(cx + 120, cy - 40, { steps: 8 });
	await expect(globe).toHaveAttribute('data-dragging', 'true');
	const dragOutlineStyle = await page.locator('[data-globe-stage]').evaluate((el) => getComputedStyle(el).outlineStyle);
	expect(dragOutlineStyle).toBe('none');
	await page.mouse.up();
	await expect(globe).toHaveAttribute('data-dragging', 'false');

	const afterDragLon = Number(await globe.getAttribute('data-lon'));
	expect(Math.abs(afterDragLon - beforeLon)).toBeGreaterThan(15);

	await page.locator('[data-globe-recenter]').click();
	await page.waitForFunction(() => {
		const el = document.querySelector('[data-dot-globe]');
		const lat = Number(el?.dataset.lat);
		const lon = Number(el?.dataset.lon);
		return Math.abs(lat - 50.85) < 1.5 && Math.abs(lon - 4.35) < 1.5;
	});

	// Switch theme and verify no errors
	await page.locator('#theme-toggle').click();
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
	await page.waitForTimeout(150);

	// Responsive mobile layout check
	await page.setViewportSize({ width: 390, height: 844 });
	await page.locator('[data-dot-globe]').scrollIntoViewIfNeeded();
	await page.waitForTimeout(150);
	const mobile = await page.evaluate(() => ({
		overflow: document.documentElement.scrollWidth > window.innerWidth,
		width: Math.round(document.querySelector('[data-dot-globe]').getBoundingClientRect().width),
		viewport: window.innerWidth,
	}));
	expect(mobile.overflow).toBe(false);
	expect(mobile.width).toBe(mobile.viewport);
	expect(pageErrors).toEqual([]);
});

test('supports keyboard rotation and stops auto-spin under prefers-reduced-motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto('/blog/');
	await scrollColumn2ToGlobe(page);

	const globe = page.locator('[data-dot-globe]');
	await expect(globe).toHaveAttribute('data-state', 'ready', { timeout: 15_000 });

	const initialLon = await globe.getAttribute('data-lon');
	await page.waitForTimeout(350);
	expect(await globe.getAttribute('data-lon')).toBe(initialLon);

	const stage = page.locator('[data-globe-stage]');
	await stage.focus();
	await page.keyboard.press('ArrowRight');
	const afterArrowLon = Number(await globe.getAttribute('data-lon'));
	expect(Math.abs(afterArrowLon - Number(initialLon))).toBeGreaterThan(8);

	await page.keyboard.press('Home');
	expect(Math.abs(Number(await globe.getAttribute('data-lat')) - 50.85)).toBeLessThan(0.5);
	expect(Math.abs(Number(await globe.getAttribute('data-lon')) - 4.35)).toBeLessThan(0.5);

	// Hover the centered Brussels pin to verify the tooltip appears
	const box = await stage.boundingBox();
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	const pinLabel = page.locator('[data-globe-pin-label]');
	await expect(pinLabel).toBeVisible();
	await expect(pinLabel).toHaveText('Brussels');
});
