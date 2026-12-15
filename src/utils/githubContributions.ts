export type ContributionLevel = 0 | 1 | 2 | 3 | 4;

export interface ContributionDay {
	date: string;
	count: number;
	level: ContributionLevel;
}

export interface ContributionData {
	total: number;
	contributions: ContributionDay[];
}

export interface MonthLabel {
	col: number;
	label: string;
	alignEnd: boolean;
}

export interface ContributionCalendar {
	weeks: (ContributionDay | null)[][];
	monthLabels: MonthLabel[];
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function getLiveContributionsEndpoint(username: string): string {
	return `https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(username)}?y=last`;
}

export function parseGitHubContributionsHtml(html: string): ContributionData {
	const countsById = new Map<string, number>();
	for (const match of html.matchAll(/<tool-tip\b[^>]*for="(contribution-day-component-[^"]+)"[^>]*>([^<]+)<\/tool-tip>/g)) {
		const text = match[2].trim();
		const countMatch = text.match(/^(\d[\d,]*)\s+contribution/);
		countsById.set(match[1], countMatch ? Number(countMatch[1].replaceAll(',', '')) : 0);
	}

	const contributions: ContributionDay[] = [];
	for (const match of html.matchAll(/<td\b[^>]*class="[^"]*ContributionCalendar-day[^"]*"[^>]*>/g)) {
		const tag = match[0];
		const date = tag.match(/data-date="(\d{4}-\d{2}-\d{2})"/)?.[1];
		const level = tag.match(/data-level="([0-4])"/)?.[1];
		const id = tag.match(/id="([^"]+)"/)?.[1];
		if (!date || level === undefined) continue;
		contributions.push({
			date,
			count: id ? (countsById.get(id) ?? 0) : 0,
			level: Number(level) as ContributionLevel,
		});
	}

	contributions.sort((a, b) => a.date.localeCompare(b.date));

	const headingMatch = html.match(/id="js-contribution-activity-description"[^>]*>([\s\S]*?)<\/h2>/);
	const headingTotal = headingMatch?.[1].match(/([\d,]+)\s+contribution/)?.[1];
	const total = headingTotal
		? Number(headingTotal.replaceAll(',', ''))
		: contributions.reduce((sum, day) => sum + day.count, 0);

	return { total, contributions };
}

export async function fetchGitHubContributions(username: string): Promise<ContributionData | null> {
	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), 5000);
	try {
		const res = await fetch(`https://github.com/users/${encodeURIComponent(username)}/contributions`, {
			signal: controller.signal,
			headers: { 'User-Agent': 'nico-grassetto-blog' },
		});
		if (res.ok) {
			const parsed = parseGitHubContributionsHtml(await res.text());
			if (parsed.contributions.length > 0) return parsed;
		}
	} catch {
		// Fall through to JSON endpoint
	} finally {
		clearTimeout(timeout);
	}

	const apiController = new AbortController();
	const apiTimeout = setTimeout(() => apiController.abort(), 5000);
	try {
		const res = await fetch(getLiveContributionsEndpoint(username), { signal: apiController.signal });
		if (!res.ok) return null;
		const payload = await res.json();
		return {
			total: payload.total.lastYear,
			contributions: payload.contributions,
		};
	} catch {
		return null;
	} finally {
		clearTimeout(apiTimeout);
	}
}

export function buildContributionCalendar(contributions: ContributionDay[]): ContributionCalendar {
	const weeks: (ContributionDay | null)[][] = [];
	let currentWeek: (ContributionDay | null)[] = Array(7).fill(null);

	for (const day of contributions) {
		const [year, month, date] = day.date.split('-').map(Number);
		const dayOfWeek = new Date(Date.UTC(year, month - 1, date)).getUTCDay();
		if (dayOfWeek === 0 && currentWeek.some((slot) => slot !== null)) {
			weeks.push(currentWeek);
			currentWeek = Array(7).fill(null);
		}
		currentWeek[dayOfWeek] = day;
	}
	if (currentWeek.some((slot) => slot !== null)) {
		weeks.push(currentWeek);
	}

	const rawLabels: { col: number; label: string }[] = [];
	let previousMonth = -1;
	for (let col = 0; col < weeks.length; col++) {
		const firstDay = weeks[col].find((slot): slot is ContributionDay => slot !== null);
		if (!firstDay) continue;
		const month = Number(firstDay.date.slice(5, 7)) - 1;
		if (month !== previousMonth) {
			rawLabels.push({ col, label: MONTH_NAMES[month] });
			previousMonth = month;
		}
	}

	if (rawLabels.length >= 2 && rawLabels[1].col - rawLabels[0].col < 3) {
		rawLabels.shift();
	}

	const monthLabels: MonthLabel[] = rawLabels.map((item) => ({
		col: item.col,
		label: item.label,
		alignEnd: weeks.length - item.col < 3,
	}));

	return { weeks, monthLabels };
}

export function formatContributionTooltip(day: ContributionDay): string {
	const [year, month, date] = day.date.split('-').map(Number);
	const formattedDate = `${MONTH_NAMES[month - 1]} ${date}, ${year}`;
	if (day.count === 0) return `No contributions on ${formattedDate}`;
	return `${day.count.toLocaleString('en-US')} ${day.count === 1 ? 'contribution' : 'contributions'} on ${formattedDate}`;
}
