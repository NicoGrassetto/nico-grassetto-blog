import { EARTH_DOT_MASK_BASE64, EARTH_DOT_SAMPLES, EARTH_LAND_COUNT } from '../data/earthDots';

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

export interface GlobePin {
	id: string;
	name: string;
	lat: number;
	lon: number;
	home?: boolean;
}

export const BRUSSELS_COORDS = { lat: 50.8503, lon: 4.3517 } as const;
export const INITIAL_VIEW = { lat: 30, lon: 8 } as const;

export const GLOBE_PINS: readonly GlobePin[] = [
	{ id: 'brussels', name: 'Brussels', lat: 50.8503, lon: 4.3517, home: true },
	{ id: 'seattle', name: 'Seattle', lat: 47.6062, lon: -122.3321 },
	{ id: 'venice', name: 'Venice', lat: 45.4408, lon: 12.3155 },
	{ id: 'padua', name: 'Padua', lat: 45.4064, lon: 11.8768 },
	{ id: 'london', name: 'London', lat: 51.5074, lon: -0.1278 },
	{ id: 'tokyo', name: 'Tokyo', lat: 35.6762, lon: 139.6503 },
	{ id: 'osaka', name: 'Osaka', lat: 34.6937, lon: 135.5023 },
	{ id: 'kyoto', name: 'Kyoto', lat: 35.0116, lon: 135.7681 },
	{ id: 'paris', name: 'Paris', lat: 48.8566, lon: 2.3522 },
	{ id: 'cabarete', name: 'Cabarete', lat: 19.7498, lon: -70.4083 },
];

export function latLonToCartesian(latDeg: number, lonDeg: number, radius = 1): [number, number, number] {
	const lat = latDeg * DEG_TO_RAD;
	const lon = lonDeg * DEG_TO_RAD;
	const cosLat = Math.cos(lat);
	return [
		cosLat * Math.sin(lon) * radius,
		Math.sin(lat) * radius,
		cosLat * Math.cos(lon) * radius,
	];
}

export function wrapLongitude(lonDeg: number): number {
	const wrapped = ((((lonDeg + 180) % 360) + 360) % 360) - 180;
	return wrapped === -180 ? 180 : wrapped;
}

export interface DecodedEarthDots {
	positions: Float32Array;
	coastWeights: Float32Array;
	count: number;
}

export function decodeEarthDots(): DecodedEarthDots {
	const binary = atob(EARTH_DOT_MASK_BASE64);
	const positions = new Float32Array(EARTH_LAND_COUNT * 3);
	const coastWeights = new Float32Array(EARTH_LAND_COUNT);
	let cursor = 0;

	for (let i = 0; i < EARTH_DOT_SAMPLES; i++) {
		const byte = binary.charCodeAt(i >> 2);
		const cls = (byte >> ((i & 3) * 2)) & 3;
		if (cls === 0) continue;

		const y = 1 - ((i + 0.5) * 2) / EARTH_DOT_SAMPLES;
		const r = Math.sqrt(1 - y * y);
		const theta = i * GOLDEN_ANGLE;

		const p = cursor * 3;
		positions[p] = Math.cos(theta) * r;
		positions[p + 1] = y;
		positions[p + 2] = Math.sin(theta) * r;
		coastWeights[cursor] = cls === 2 ? 1 : 0;
		cursor++;
	}

	return { positions, coastWeights, count: cursor };
}

export interface GraticuleDots {
	positions: Float32Array;
	emphasis: Float32Array;
	count: number;
}

export function buildGraticuleDots(radius = 0.996): GraticuleDots {
	const positions: number[] = [];
	const emphasis: number[] = [];

	const parallels = [-60, -30, 0, 30, 60];
	const baseStepDeg = 4.5;
	for (const lat of parallels) {
		const circumferenceScale = Math.cos(lat * DEG_TO_RAD);
		const steps = Math.max(18, Math.round((360 * circumferenceScale) / baseStepDeg));
		const weight = lat === 0 ? 1 : 0.55;
		for (let i = 0; i < steps; i++) {
			const lon = -180 + (i * 360) / steps;
			const [x, y, z] = latLonToCartesian(lat, lon, radius);
			positions.push(x, y, z);
			emphasis.push(weight);
		}
	}

	const meridianStepDeg = 5;
	for (let lon = -180; lon < 180; lon += 30) {
		const weight = lon === 0 ? 0.85 : 0.5;
		for (let lat = -75; lat <= 75; lat += meridianStepDeg) {
			if (lat === -60 || lat === -30 || lat === 0 || lat === 30 || lat === 60) continue;
			const [x, y, z] = latLonToCartesian(lat, lon, radius);
			positions.push(x, y, z);
			emphasis.push(weight);
		}
	}

	return {
		positions: new Float32Array(positions),
		emphasis: new Float32Array(emphasis),
		count: emphasis.length,
	};
}

export interface SubsolarPoint {
	lat: number;
	lon: number;
	direction: [number, number, number];
}

/**
 * Low-precision solar ephemeris (Jean Meeus) accurate to < 0.5 deg across centuries.
 */
export function getSubsolarPoint(date = new Date()): SubsolarPoint {
	const daysSinceJ2000 = date.getTime() / 86_400_000 - 10_957.5;
	const meanLonDeg = (((280.46 + 0.9856474 * daysSinceJ2000) % 360) + 360) % 360;
	const meanAnomalyRad = (357.528 + 0.9856003 * daysSinceJ2000) * DEG_TO_RAD;
	const eclipticLonRad =
		(meanLonDeg + 1.915 * Math.sin(meanAnomalyRad) + 0.02 * Math.sin(2 * meanAnomalyRad)) * DEG_TO_RAD;
	const obliquityRad = (23.439 - 0.0000004 * daysSinceJ2000) * DEG_TO_RAD;

	const declRad = Math.asin(Math.sin(obliquityRad) * Math.sin(eclipticLonRad));
	const raRad = Math.atan2(
		Math.cos(obliquityRad) * Math.sin(eclipticLonRad),
		Math.cos(eclipticLonRad),
	);
	const eotDeg = wrapLongitude(meanLonDeg - raRad * RAD_TO_DEG);

	const utcHours =
		date.getUTCHours() +
		date.getUTCMinutes() / 60 +
		date.getUTCSeconds() / 3600 +
		date.getUTCMilliseconds() / 3_600_000;

	const lat = declRad * RAD_TO_DEG;
	const lon = wrapLongitude(180 - utcHours * 15 - eotDeg);

	return {
		lat,
		lon,
		direction: latLonToCartesian(lat, lon, 1),
	};
}

export function formatCoordinates(latDeg: number, lonDeg: number): string {
	const clampedLat = Math.max(-90, Math.min(90, latDeg));
	const wrappedLon = wrapLongitude(lonDeg);
	const latHemi = clampedLat >= 0 ? 'N' : 'S';
	const lonHemi = wrappedLon >= 0 ? 'E' : 'W';
	const latStr = Math.abs(clampedLat).toFixed(1).padStart(4, '0');
	const lonStr = Math.abs(wrappedLon).toFixed(1).padStart(5, '0');
	return `${latStr}°${latHemi}  ${lonStr}°${lonHemi}`;
}

export function formatUtcClock(date = new Date()): string {
	const hh = String(date.getUTCHours()).padStart(2, '0');
	const mm = String(date.getUTCMinutes()).padStart(2, '0');
	return `${hh}:${mm} UTC`;
}
