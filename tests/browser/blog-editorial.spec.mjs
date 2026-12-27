import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';

const html = await readFile(new URL('../../.github/extensions/blog-editorial/index.html', import.meta.url), 'utf8');

for (const width of [1100, 390]) {
	test(`shows statuses beside all items and preserves edits when posts refresh at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 900 });
		await page.clock.install();
		const posts = [
			{ title: 'Published post', status: 'published', date: '2026-01-01', path: 'src/content/blog/published.md' },
			{ title: 'Draft post', status: 'draft', date: '2026-01-02', path: 'src/content/blog/draft.md' },
		];
		await page.route('http://editorial.test/**', async (route) => {
			const path = new URL(route.request().url()).pathname;
			if (path === '/') return route.fulfill({ contentType: 'text/html', body: html });
			if (path === '/api/state') return route.fulfill({ json: { posts, ideas: [{ id: 'one', title: 'An idea', notes: 'Notes' }], revision: '0' } });
			if (path === '/api/posts') return route.fulfill({ json: [...posts, { title: 'New draft', status: 'draft', date: '2026-01-03', path: 'src/content/blog/new.md' }] });
			return route.fulfill({ status: 404 });
		});
		await page.goto('http://editorial.test/');
		for (const [title, status] of [['Published post', 'Published'], ['Draft post', 'Draft'], ['An idea', 'Idea']]) {
			const item = page.locator('li').filter({ hasText: title });
			await expect(item.locator('.item-heading')).toContainText(status);
		}
		await expect(page.locator('nav')).toHaveCount(0);
		await page.getByLabel('Title').fill('Unsaved idea');
		await page.clock.fastForward(11000);
		await expect(page.locator('li').filter({ hasText: 'New draft' }).locator('.badge')).toHaveText('Draft');
		await expect(page.getByLabel('Title')).toHaveValue('Unsaved idea');
		expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
	});
}
