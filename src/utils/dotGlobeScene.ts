import {
	BufferAttribute,
	BufferGeometry,
	Color,
	Group,
	NormalBlending,
	PerspectiveCamera,
	Points,
	Scene,
	ShaderMaterial,
	Vector3,
	WebGLRenderer,
} from 'three';
import {
	BRUSSELS_COORDS,
	GLOBE_PINS,
	INITIAL_VIEW,
	buildGraticuleDots,
	decodeEarthDots,
	formatCoordinates,
	formatUtcClock,
	getSubsolarPoint,
	latLonToCartesian,
	wrapLongitude,
} from './globeMath';

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const MAX_PITCH = 75 * DEG_TO_RAD;
const AUTO_SPIN_SPEED = 0.065;
const INERTIA_DAMPING = 4.2;
const THEME_TRANSITION_SECONDS = 0.4;
const CAMERA_Z = 4.2;

interface ThemePalette {
	coast: Color;
	inland: Color;
	twilight: Color;
	graticule: Color;
	beacon: Color;
	beaconCore: Color;
	backAlpha: number;
}

const PALETTES: Record<'dark' | 'light', ThemePalette> = {
	dark: {
		coast: new Color('#ecebe8'),
		inland: new Color('#b4b1aa'),
		twilight: new Color('#8bbae6'),
		graticule: new Color('#84817c'),
		beacon: new Color('#8bbae6'),
		beaconCore: new Color('#ecebe8'),
		backAlpha: 0.21,
	},
	light: {
		coast: new Color('#1c1b19'),
		inland: new Color('#524f49'),
		twilight: new Color('#3b75ad'),
		graticule: new Color('#6b6862'),
		beacon: new Color('#3b75ad'),
		beaconCore: new Color('#f7f6f2'),
		backAlpha: 0.18,
	},
};

function readTheme(): 'dark' | 'light' {
	return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
}

function clonePalette(source: ThemePalette): ThemePalette {
	return {
		coast: source.coast.clone(),
		inland: source.inland.clone(),
		twilight: source.twilight.clone(),
		graticule: source.graticule.clone(),
		beacon: source.beacon.clone(),
		beaconCore: source.beaconCore.clone(),
		backAlpha: source.backAlpha,
	};
}

function shortestAngleDelta(current: number, target: number): number {
	return Math.atan2(Math.sin(target - current), Math.cos(target - current));
}

const LAND_VERTEX_SHADER = /* glsl */ `
	attribute float aCoast;
	uniform float uPointScale;
	uniform vec3 uSunDir;
	uniform vec3 uColorCoast;
	uniform vec3 uColorInland;
	uniform vec3 uColorTwilight;
	uniform float uBackAlpha;

	varying vec3 vColor;
	varying float vAlpha;

	void main() {
		vec3 unitPos = normalize(position);
		vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
		vec3 viewNormal = normalize(normalMatrix * unitPos);
		vec3 viewDir = normalize(-mvPosition.xyz);

		float facing = dot(viewNormal, viewDir);
		float frontFactor = smoothstep(-0.22, 0.26, facing);

		float sunDot = dot(unitPos, uSunDir);
		float daylight = smoothstep(-0.18, 0.22, sunDot);
		float twilightBand = exp(-pow((sunDot - 0.02) / 0.14, 2.0));

		float coastBoost = aCoast;
		float solarLum = mix(mix(0.42, 0.56, coastBoost), 1.0, daylight);

		vec3 baseInk = mix(uColorInland, uColorCoast, coastBoost);
		float twilightMix = twilightBand * frontFactor * mix(0.22, 0.36, coastBoost);
		vColor = mix(baseInk, uColorTwilight, twilightMix);

		float frontAlpha = mix(0.60, 0.96, coastBoost) * solarLum;
		float backAlpha = uBackAlpha * mix(0.80, 1.15, coastBoost) * mix(0.80, 1.0, daylight);
		vAlpha = mix(backAlpha, frontAlpha, frontFactor);

		float baseCssDiameter = mix(2.2, 3.05, coastBoost);
		float limbTaper = mix(0.76, 1.0, smoothstep(-0.05, 0.45, facing));
		float depthSize = mix(0.68, 1.0, frontFactor) * limbTaper * mix(0.88, 1.04, daylight);
		gl_PointSize = max(1.0, baseCssDiameter * depthSize * uPointScale * (${CAMERA_Z.toFixed(1)} / -mvPosition.z));

		gl_Position = projectionMatrix * mvPosition;
	}
`;

const LAND_FRAGMENT_SHADER = /* glsl */ `
	varying vec3 vColor;
	varying float vAlpha;

	void main() {
		vec2 uv = gl_PointCoord - vec2(0.5);
		float dist = length(uv);
		if (dist > 0.5) discard;
		float edge = smoothstep(0.5, 0.24, dist);
		gl_FragColor = vec4(vColor, vAlpha * edge);
	}
`;

const GRATICULE_VERTEX_SHADER = /* glsl */ `
	attribute float aEmphasis;
	uniform float uPointScale;
	uniform vec3 uColorGraticule;

	varying vec3 vColor;
	varying float vAlpha;

	void main() {
		vec3 unitPos = normalize(position);
		vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
		vec3 viewNormal = normalize(normalMatrix * unitPos);
		vec3 viewDir = normalize(-mvPosition.xyz);

		float facing = dot(viewNormal, viewDir);
		float frontFactor = smoothstep(-0.18, 0.22, facing);
		float limb = exp(-pow(facing / 0.22, 2.0));

		vColor = uColorGraticule;
		float frontAlpha = mix(0.18, 0.34, aEmphasis) + limb * 0.12;
		float backAlpha = mix(0.06, 0.11, aEmphasis);
		vAlpha = mix(backAlpha, frontAlpha, frontFactor);

		float baseCssDiameter = mix(1.5, 1.9, aEmphasis);
		gl_PointSize = max(1.0, baseCssDiameter * mix(0.75, 1.0, frontFactor) * uPointScale * (${CAMERA_Z.toFixed(1)} / -mvPosition.z));

		gl_Position = projectionMatrix * mvPosition;
	}
`;

const BEACON_CORE_VERTEX_SHADER = /* glsl */ `
	attribute float aHome;
	attribute float aPinIndex;
	uniform float uPointScale;
	uniform float uHoveredIndex;
	varying float vFront;
	varying float vHome;
	varying float vHovered;

	void main() {
		vec3 unitPos = normalize(position);
		vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
		vec3 viewNormal = normalize(normalMatrix * unitPos);
		vec3 viewDir = normalize(-mvPosition.xyz);

		vFront = smoothstep(-0.15, 0.20, dot(viewNormal, viewDir));
		vHome = aHome;
		vHovered = 1.0 - step(0.5, abs(aPinIndex - uHoveredIndex));

		float baseSize = mix(4.8, 6.2, aHome) + vHovered * 1.8;
		gl_PointSize = max(2.0, baseSize * mix(0.68, 1.0, vFront) * uPointScale * (${CAMERA_Z.toFixed(1)} / -mvPosition.z));
		gl_Position = projectionMatrix * mvPosition;
	}
`;

const BEACON_CORE_FRAGMENT_SHADER = /* glsl */ `
	uniform vec3 uColorBeacon;
	uniform vec3 uColorCore;
	varying float vFront;
	varying float vHome;
	varying float vHovered;

	void main() {
		vec2 uv = gl_PointCoord - vec2(0.5);
		float dist = length(uv);
		if (dist > 0.5) discard;
		float outer = smoothstep(0.5, 0.28, dist);
		float inner = smoothstep(0.24, 0.09, dist);
		float coreMix = mix(0.58, 0.78, max(vHome, vHovered));
		vec3 col = mix(uColorBeacon, uColorCore, inner * coreMix * vFront);
		float alpha = outer * mix(0.20, 1.0, vFront);
		gl_FragColor = vec4(col, alpha);
	}
`;

const BEACON_RING_VERTEX_SHADER = /* glsl */ `
	uniform float uPointScale;
	uniform float uPulse;
	varying float vFront;
	varying float vPulse;

	void main() {
		vec3 unitPos = normalize(position);
		vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
		vec3 viewNormal = normalize(normalMatrix * unitPos);
		vec3 viewDir = normalize(-mvPosition.xyz);

		vFront = smoothstep(-0.02, 0.24, dot(viewNormal, viewDir));
		vPulse = uPulse;

		float diameter = mix(8.0, 26.0, uPulse);
		gl_PointSize = max(2.0, diameter * uPointScale * (${CAMERA_Z.toFixed(1)} / -mvPosition.z));
		gl_Position = projectionMatrix * mvPosition;
	}
`;

const BEACON_RING_FRAGMENT_SHADER = /* glsl */ `
	uniform vec3 uColorBeacon;
	varying float vFront;
	varying float vPulse;

	void main() {
		vec2 uv = gl_PointCoord - vec2(0.5);
		float dist = length(uv);
		float ring = smoothstep(0.5, 0.42, dist) * smoothstep(0.32, 0.40, dist);
		float fade = (1.0 - vPulse) * (1.0 - vPulse);
		float alpha = ring * fade * vFront * 0.78;
		if (alpha < 0.01) discard;
		gl_FragColor = vec4(uColorBeacon, alpha);
	}
`;

export interface DotGlobeHandle {
	destroy(): void;
}

export function mountDotGlobe(root: HTMLElement): DotGlobeHandle | null {
	const stage = root.querySelector<HTMLElement>('[data-globe-stage]')!;
	const canvas = root.querySelector<HTMLCanvasElement>('[data-globe-canvas]')!;
	const pinLabelEl = root.querySelector<HTMLElement>('[data-globe-pin-label]')!;
	const coordsEl = root.querySelector<HTMLElement>('[data-globe-coords]')!;
	const recenterBtn = root.querySelector<HTMLButtonElement>('[data-globe-recenter]')!;
	const utcEl = root.querySelector<HTMLElement>('[data-globe-utc]')!;

	let renderer: WebGLRenderer;
	try {
		renderer = new WebGLRenderer({
			canvas,
			alpha: true,
			antialias: true,
			powerPreference: 'low-power',
		});
	} catch {
		root.dataset.state = 'fallback';
		return null;
	}

	const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
	let reducedMotion = reducedMotionQuery.matches;

	const scene = new Scene();
	const camera = new PerspectiveCamera(34, 1, 0.1, 20);
	camera.position.z = CAMERA_Z;

	const globeGroup = new Group();
	globeGroup.rotation.order = 'XYZ';
	scene.add(globeGroup);

	const initialPalette = PALETTES[readTheme()];
	const currentPalette = clonePalette(initialPalette);
	let startPalette = clonePalette(initialPalette);
	let targetPalette = initialPalette;
	let themeProgress = 1;

	const subsolar = getSubsolarPoint(new Date());
	const sunDir = new Vector3(...subsolar.direction);

	// 1. Stippled graticule micro-dots
	const grat = buildGraticuleDots(0.996);
	const graticuleGeo = new BufferGeometry();
	graticuleGeo.setAttribute('position', new BufferAttribute(grat.positions, 3));
	graticuleGeo.setAttribute('aEmphasis', new BufferAttribute(grat.emphasis, 1));
	const graticuleMat = new ShaderMaterial({
		uniforms: {
			uPointScale: { value: 1 },
			uColorGraticule: { value: currentPalette.graticule },
		},
		vertexShader: GRATICULE_VERTEX_SHADER,
		fragmentShader: LAND_FRAGMENT_SHADER,
		transparent: true,
		depthWrite: false,
		depthTest: false,
		blending: NormalBlending,
	});
	const graticulePoints = new Points(graticuleGeo, graticuleMat);
	graticulePoints.renderOrder = 0;
	globeGroup.add(graticulePoints);

	// 2. Natural Earth Fibonacci land + coastline stipple dots
	const land = decodeEarthDots();
	const landGeo = new BufferGeometry();
	landGeo.setAttribute('position', new BufferAttribute(land.positions, 3));
	landGeo.setAttribute('aCoast', new BufferAttribute(land.coastWeights, 1));
	const landMat = new ShaderMaterial({
		uniforms: {
			uPointScale: { value: 1 },
			uSunDir: { value: sunDir },
			uColorCoast: { value: currentPalette.coast },
			uColorInland: { value: currentPalette.inland },
			uColorTwilight: { value: currentPalette.twilight },
			uBackAlpha: { value: currentPalette.backAlpha },
		},
		vertexShader: LAND_VERTEX_SHADER,
		fragmentShader: LAND_FRAGMENT_SHADER,
		transparent: true,
		depthWrite: false,
		depthTest: false,
		blending: NormalBlending,
	});
	const landPoints = new Points(landGeo, landMat);
	landPoints.renderOrder = 1;
	globeGroup.add(landPoints);

	// 3. City pins (all 9 locations + calm Brussels home pulse ring)
	const pinPositions = new Float32Array(GLOBE_PINS.length * 3);
	const pinHomes = new Float32Array(GLOBE_PINS.length);
	const pinIndices = new Float32Array(GLOBE_PINS.length);
	const pinLocalVectors = GLOBE_PINS.map((pin, idx) => {
		const [x, y, z] = latLonToCartesian(pin.lat, pin.lon, 1.006);
		pinPositions[idx * 3] = x;
		pinPositions[idx * 3 + 1] = y;
		pinPositions[idx * 3 + 2] = z;
		pinHomes[idx] = pin.home ? 1 : 0;
		pinIndices[idx] = idx;
		return new Vector3(x, y, z);
	});

	const beaconGeo = new BufferGeometry();
	beaconGeo.setAttribute('position', new BufferAttribute(pinPositions, 3));
	beaconGeo.setAttribute('aHome', new BufferAttribute(pinHomes, 1));
	beaconGeo.setAttribute('aPinIndex', new BufferAttribute(pinIndices, 1));

	const beaconCoreMat = new ShaderMaterial({
		uniforms: {
			uPointScale: { value: 1 },
			uHoveredIndex: { value: -1 },
			uColorBeacon: { value: currentPalette.beacon },
			uColorCore: { value: currentPalette.beaconCore },
		},
		vertexShader: BEACON_CORE_VERTEX_SHADER,
		fragmentShader: BEACON_CORE_FRAGMENT_SHADER,
		transparent: true,
		depthWrite: false,
		depthTest: false,
		blending: NormalBlending,
	});
	const beaconCore = new Points(beaconGeo, beaconCoreMat);
	beaconCore.renderOrder = 2;
	globeGroup.add(beaconCore);

	const bruPos = new Float32Array(latLonToCartesian(BRUSSELS_COORDS.lat, BRUSSELS_COORDS.lon, 1.006));
	const homeRingGeo = new BufferGeometry();
	homeRingGeo.setAttribute('position', new BufferAttribute(bruPos, 3));

	const beaconRingMat = new ShaderMaterial({
		uniforms: {
			uPointScale: { value: 1 },
			uPulse: { value: 0 },
			uColorBeacon: { value: currentPalette.beacon },
		},
		vertexShader: BEACON_RING_VERTEX_SHADER,
		fragmentShader: BEACON_RING_FRAGMENT_SHADER,
		transparent: true,
		depthWrite: false,
		depthTest: false,
		blending: NormalBlending,
	});
	const beaconRing = new Points(homeRingGeo, beaconRingMat);
	beaconRing.renderOrder = 3;
	globeGroup.add(beaconRing);

	// Rotation & interaction state
	let yaw = -INITIAL_VIEW.lon * DEG_TO_RAD;
	let pitch = INITIAL_VIEW.lat * DEG_TO_RAD;
	let yawVel = 0;
	let pitchVel = 0;
	let isDragging = false;
	let activePointerId: number | null = null;
	let downPointerX = 0;
	let downPointerY = 0;
	let dragDistance = 0;
	let lastPointerX = 0;
	let lastPointerY = 0;
	let lastMoveTime = 0;
	let pointerLocalX: number | null = null;
	let pointerLocalY: number | null = null;
	let hoveredPinIndex = -1;
	let userPausedSpin = false;
	let targetYaw: number | null = null;
	let targetPitch: number | null = null;
	let pulsePhase = 0;
	let cssWidth = 512;
	let cssHeight = 512;

	let isVisible = true;
	let rafId = 0;
	let lastFrameTime = 0;
	let destroyed = false;

	const tempWorld = new Vector3();
	const tempProj = new Vector3();

	function syncUniformPointScale() {
		const dpr = Math.min(window.devicePixelRatio || 1, 2);
		const scale = (cssWidth / 512) * dpr;
		graticuleMat.uniforms.uPointScale.value = scale;
		landMat.uniforms.uPointScale.value = scale;
		beaconCoreMat.uniforms.uPointScale.value = scale;
		beaconRingMat.uniforms.uPointScale.value = scale;
	}

	function resize() {
		const rect = stage.getBoundingClientRect();
		const width = Math.max(1, Math.round(rect.width));
		const height = Math.max(1, Math.round(rect.height));
		const dpr = Math.min(window.devicePixelRatio || 1, 2);
		cssWidth = width;
		cssHeight = height;
		renderer.setPixelRatio(dpr);
		renderer.setSize(width, height, false);
		camera.aspect = width / height;
		camera.updateProjectionMatrix();
		syncUniformPointScale();
		renderOnce();
	}

	function updateSolarClock() {
		const now = new Date();
		const solar = getSubsolarPoint(now);
		sunDir.set(...solar.direction);
		utcEl.textContent = formatUtcClock(now);
	}

	let lastRenderedCoords = '';
	function syncReadout() {
		const centerLat = pitch * RAD_TO_DEG;
		const centerLon = wrapLongitude(-yaw * RAD_TO_DEG);
		const formatted = formatCoordinates(centerLat, centerLon);
		if (formatted !== lastRenderedCoords) {
			lastRenderedCoords = formatted;
			coordsEl.textContent = formatted;
		}
		root.dataset.lat = centerLat.toFixed(1);
		root.dataset.lon = centerLon.toFixed(1);
	}

	interface ProjectedPin {
		index: number;
		name: string;
		x: number;
		y: number;
	}

	function projectFrontPins(): ProjectedPin[] {
		globeGroup.updateMatrixWorld(true);
		const front: ProjectedPin[] = [];
		for (let i = 0; i < GLOBE_PINS.length; i++) {
			tempWorld.copy(pinLocalVectors[i]).applyMatrix4(globeGroup.matrixWorld);
			if (tempWorld.z <= 0.24) continue;
			tempProj.copy(tempWorld).project(camera);
			front.push({
				index: i,
				name: GLOBE_PINS[i].name,
				x: (tempProj.x * 0.5 + 0.5) * cssWidth,
				y: (-tempProj.y * 0.5 + 0.5) * cssHeight,
			});
		}
		return front;
	}

	function hitTestPin(localX: number, localY: number) {
		const front = projectFrontPins();
		let closest: ProjectedPin | null = null;
		let minDistSq = 14 * 14;
		for (const pin of front) {
			const dx = pin.x - localX;
			const dy = pin.y - localY;
			const distSq = dx * dx + dy * dy;
			if (distSq <= minDistSq) {
				minDistSq = distSq;
				closest = pin;
			}
		}
		if (!closest) return null;
		const cluster = front.filter((pin) => {
			const dx = pin.x - closest!.x;
			const dy = pin.y - closest!.y;
			return dx * dx + dy * dy <= 8 * 8;
		});
		return { closest, cluster };
	}

	function clearHoveredPin() {
		if (hoveredPinIndex !== -1) {
			hoveredPinIndex = -1;
			beaconCoreMat.uniforms.uHoveredIndex.value = -1;
		}
		pinLabelEl.hidden = true;
		stage.dataset.hoverPin = 'false';
	}

	function syncHoveredPin() {
		if (isDragging || pointerLocalX === null || pointerLocalY === null) {
			clearHoveredPin();
			return;
		}
		const hit = hitTestPin(pointerLocalX, pointerLocalY);
		if (!hit) {
			clearHoveredPin();
			return;
		}
		hoveredPinIndex = hit.closest.index;
		beaconCoreMat.uniforms.uHoveredIndex.value = hoveredPinIndex;
		stage.dataset.hoverPin = 'true';

		const label = hit.cluster.map((pin) => pin.name).join(' · ');
		if (pinLabelEl.textContent !== label) {
			pinLabelEl.textContent = label;
		}
		pinLabelEl.hidden = false;

		const labelWidth = pinLabelEl.offsetWidth;
		const labelHeight = pinLabelEl.offsetHeight;
		const left = Math.max(12, Math.min(cssWidth - labelWidth - 12, hit.closest.x - labelWidth / 2));
		const top = Math.max(12, hit.closest.y - labelHeight - 10);
		pinLabelEl.style.left = `${left.toFixed(1)}px`;
		pinLabelEl.style.top = `${top.toFixed(1)}px`;
	}

	function applyPaletteStep(dt: number) {
		if (themeProgress >= 1) return;
		themeProgress = reducedMotion ? 1 : Math.min(1, themeProgress + dt / THEME_TRANSITION_SECONDS);
		const eased = 1 - Math.pow(1 - themeProgress, 3);
		currentPalette.coast.copy(startPalette.coast).lerp(targetPalette.coast, eased);
		currentPalette.inland.copy(startPalette.inland).lerp(targetPalette.inland, eased);
		currentPalette.twilight.copy(startPalette.twilight).lerp(targetPalette.twilight, eased);
		currentPalette.graticule.copy(startPalette.graticule).lerp(targetPalette.graticule, eased);
		currentPalette.beacon.copy(startPalette.beacon).lerp(targetPalette.beacon, eased);
		currentPalette.beaconCore.copy(startPalette.beaconCore).lerp(targetPalette.beaconCore, eased);
		currentPalette.backAlpha =
			startPalette.backAlpha + (targetPalette.backAlpha - startPalette.backAlpha) * eased;
		landMat.uniforms.uBackAlpha.value = currentPalette.backAlpha;
	}

	function renderOnce() {
		globeGroup.rotation.x = pitch;
		globeGroup.rotation.y = yaw;
		beaconRing.visible = !reducedMotion;
		syncReadout();
		syncHoveredPin();
		renderer.render(scene, camera);
	}

	function needsAnimation(): boolean {
		if (!isVisible || document.hidden || destroyed) return false;
		if (isDragging || targetYaw !== null || themeProgress < 1) return true;
		if (Math.abs(yawVel) > 0.002 || Math.abs(pitchVel) > 0.002) return true;
		if (!reducedMotion && !userPausedSpin) return true;
		return false;
	}

	function scheduleFrame() {
		if (rafId !== 0 || !needsAnimation()) return;
		lastFrameTime = performance.now();
		rafId = requestAnimationFrame(tick);
	}

	function stopLoop() {
		if (rafId !== 0) {
			cancelAnimationFrame(rafId);
			rafId = 0;
		}
	}

	function tick(now: number) {
		rafId = 0;
		if (destroyed || !isVisible || document.hidden) return;

		const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
		lastFrameTime = now;

		applyPaletteStep(dt);

		if (targetYaw !== null && targetPitch !== null) {
			const dy = shortestAngleDelta(yaw, targetYaw);
			const dp = targetPitch - pitch;
			const alpha = reducedMotion ? 1 : 1 - Math.exp(-6.5 * dt);
			yaw += dy * alpha;
			pitch += dp * alpha;
			yawVel = 0;
			pitchVel = 0;
			if (Math.abs(dy) < 0.0015 && Math.abs(dp) < 0.0015) {
				yaw = targetYaw;
				pitch = targetPitch;
				targetYaw = null;
				targetPitch = null;
			}
		} else if (!isDragging) {
			if (Math.abs(yawVel) > 0.0005 || Math.abs(pitchVel) > 0.0005) {
				yaw += yawVel * dt;
				pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch + pitchVel * dt));
				const decay = Math.exp(-INERTIA_DAMPING * dt);
				yawVel *= decay;
				pitchVel *= decay;
				if (Math.abs(yawVel) < 0.002) yawVel = 0;
				if (Math.abs(pitchVel) < 0.002) pitchVel = 0;
			}

			if (!reducedMotion && !userPausedSpin) {
				const coastBlend = Math.min(1, Math.abs(yawVel) / 0.2);
				yaw += AUTO_SPIN_SPEED * (1 - coastBlend) * dt;
			}
		}

		if (!reducedMotion) {
			pulsePhase = (pulsePhase + dt / 3.6) % 1;
			beaconRingMat.uniforms.uPulse.value = pulsePhase;
		}

		renderOnce();

		if (needsAnimation()) {
			rafId = requestAnimationFrame(tick);
		}
	}

	function isInsideSphere(clientX: number, clientY: number): boolean {
		const rect = stage.getBoundingClientRect();
		const cx = rect.left + rect.width / 2;
		const cy = rect.top + rect.height / 2;
		const radius = Math.min(rect.width, rect.height) * 0.43;
		const dx = clientX - cx;
		const dy = clientY - cy;
		return dx * dx + dy * dy <= radius * radius;
	}

	function onPointerDown(event: PointerEvent) {
		if (event.button !== 0) return;
		if (!isInsideSphere(event.clientX, event.clientY)) return;
		event.preventDefault();
		stage.setPointerCapture(event.pointerId);
		activePointerId = event.pointerId;
		isDragging = true;
		targetYaw = null;
		targetPitch = null;
		yawVel = 0;
		pitchVel = 0;
		downPointerX = event.clientX;
		downPointerY = event.clientY;
		dragDistance = 0;
		lastPointerX = event.clientX;
		lastPointerY = event.clientY;
		lastMoveTime = performance.now();
		root.dataset.dragging = 'true';
		clearHoveredPin();
		scheduleFrame();
	}

	function onPointerMove(event: PointerEvent) {
		const rect = stage.getBoundingClientRect();
		if (!isDragging) {
			if (event.pointerType !== 'touch') {
				pointerLocalX = event.clientX - rect.left;
				pointerLocalY = event.clientY - rect.top;
				stage.dataset.hoverSphere = isInsideSphere(event.clientX, event.clientY) ? 'true' : 'false';
				const prevHovered = hoveredPinIndex;
				syncHoveredPin();
				if (prevHovered !== hoveredPinIndex) {
					renderer.render(scene, camera);
				}
			}
			return;
		}
		if (event.pointerId !== activePointerId) return;

		const now = performance.now();
		const dx = event.clientX - lastPointerX;
		const dy = event.clientY - lastPointerY;
		dragDistance = Math.hypot(event.clientX - downPointerX, event.clientY - downPointerY);
		const dt = Math.max(0.008, (now - lastMoveTime) / 1000);
		lastPointerX = event.clientX;
		lastPointerY = event.clientY;
		lastMoveTime = now;

		const sensitivity = 2.6 / Math.max(220, cssWidth);
		const dYaw = dx * sensitivity;
		const dPitch = dy * sensitivity;
		yaw += dYaw;
		pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch + dPitch));

		yawVel = yawVel * 0.35 + (dYaw / dt) * 0.65;
		pitchVel = pitchVel * 0.35 + (dPitch / dt) * 0.65;

		renderOnce();
	}

	function endDrag(event: PointerEvent) {
		if (!isDragging || event.pointerId !== activePointerId) return;
		isDragging = false;
		activePointerId = null;
		root.dataset.dragging = 'false';
		if (stage.hasPointerCapture(event.pointerId)) {
			stage.releasePointerCapture(event.pointerId);
		}
		if (dragDistance < 5) {
			const rect = stage.getBoundingClientRect();
			const hit = hitTestPin(event.clientX - rect.left, event.clientY - rect.top);
			if (hit) {
				const pin = GLOBE_PINS[hit.closest.index];
				focusOnCoords(pin.lat, pin.lon);
				return;
			}
		}
		if (performance.now() - lastMoveTime > 90) {
			yawVel = 0;
			pitchVel = 0;
		}
		scheduleFrame();
	}

	function onPointerLeave() {
		pointerLocalX = null;
		pointerLocalY = null;
		stage.dataset.hoverSphere = 'false';
		const prevHovered = hoveredPinIndex;
		clearHoveredPin();
		if (prevHovered !== -1) {
			renderer.render(scene, camera);
		}
	}

	function onKeyDown(event: KeyboardEvent) {
		const stepYaw = 12 * DEG_TO_RAD;
		const stepPitch = 10 * DEG_TO_RAD;

		switch (event.key) {
			case 'ArrowLeft':
				event.preventDefault();
				targetYaw = null;
				targetPitch = null;
				yaw -= stepYaw;
				renderOnce();
				break;
			case 'ArrowRight':
				event.preventDefault();
				targetYaw = null;
				targetPitch = null;
				yaw += stepYaw;
				renderOnce();
				break;
			case 'ArrowUp':
				event.preventDefault();
				targetYaw = null;
				targetPitch = null;
				pitch = Math.max(-MAX_PITCH, pitch - stepPitch);
				renderOnce();
				break;
			case 'ArrowDown':
				event.preventDefault();
				targetYaw = null;
				targetPitch = null;
				pitch = Math.min(MAX_PITCH, pitch + stepPitch);
				renderOnce();
				break;
			case ' ':
				event.preventDefault();
				userPausedSpin = !userPausedSpin;
				root.dataset.spinPaused = userPausedSpin ? 'true' : 'false';
				if (userPausedSpin) {
					if (!needsAnimation()) stopLoop();
				} else {
					scheduleFrame();
				}
				break;
			case 'Home':
			case 'b':
			case 'B':
				event.preventDefault();
				recenterOnBrussels();
				break;
		}
	}

	function focusOnCoords(latDeg: number, lonDeg: number) {
		targetYaw = -lonDeg * DEG_TO_RAD;
		targetPitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, latDeg * DEG_TO_RAD));
		yawVel = 0;
		pitchVel = 0;
		if (reducedMotion) {
			yaw = targetYaw;
			pitch = targetPitch;
			targetYaw = null;
			targetPitch = null;
			renderOnce();
			return;
		}
		scheduleFrame();
	}

	function recenterOnBrussels() {
		focusOnCoords(BRUSSELS_COORDS.lat, BRUSSELS_COORDS.lon);
	}

	// Live theme synchronization via data-theme MutationObserver
	const themeObserver = new MutationObserver(() => {
		const next = PALETTES[readTheme()];
		if (next === targetPalette) return;
		startPalette = clonePalette(currentPalette);
		targetPalette = next;
		themeProgress = 0;
		if (reducedMotion || !isVisible || document.hidden) {
			applyPaletteStep(THEME_TRANSITION_SECONDS);
			renderOnce();
		} else {
			scheduleFrame();
		}
	});
	themeObserver.observe(document.documentElement, {
		attributes: true,
		attributeFilter: ['data-theme'],
	});

	// Pause WebGL RAF when off-screen or tab is hidden
	const visibilityObserver = new IntersectionObserver(
		(entries) => {
			const visible = entries[0]?.isIntersecting ?? true;
			isVisible = visible;
			root.dataset.paused = !isVisible || document.hidden ? 'true' : 'false';
			if (isVisible && !document.hidden) {
				scheduleFrame();
			} else {
				stopLoop();
			}
		},
		{ rootMargin: '60px 0px' },
	);
	visibilityObserver.observe(root);

	function onVisibilityChange() {
		root.dataset.paused = !isVisible || document.hidden ? 'true' : 'false';
		if (document.hidden) {
			stopLoop();
		} else if (isVisible) {
			updateSolarClock();
			scheduleFrame();
		}
	}

	function onReducedMotionChange(event: MediaQueryListEvent) {
		reducedMotion = event.matches;
		if (reducedMotion) {
			if (!needsAnimation()) stopLoop();
			renderOnce();
		} else {
			scheduleFrame();
		}
	}

	const resizeObserver = new ResizeObserver(() => resize());
	resizeObserver.observe(stage);

	stage.addEventListener('pointerdown', onPointerDown);
	stage.addEventListener('pointermove', onPointerMove);
	stage.addEventListener('pointerup', endDrag);
	stage.addEventListener('pointercancel', endDrag);
	stage.addEventListener('pointerleave', onPointerLeave);
	stage.addEventListener('keydown', onKeyDown);
	recenterBtn.addEventListener('click', recenterOnBrussels);
	document.addEventListener('visibilitychange', onVisibilityChange);
	reducedMotionQuery.addEventListener('change', onReducedMotionChange);

	updateSolarClock();
	const solarInterval = window.setInterval(() => {
		if (!document.hidden && isVisible) {
			updateSolarClock();
			renderOnce();
		}
	}, 30_000);

	root.dataset.state = 'ready';
	root.dataset.dragging = 'false';
	root.dataset.spinPaused = 'false';
	root.dataset.paused = 'false';

	resize();
	scheduleFrame();

	return {
		destroy() {
			destroyed = true;
			stopLoop();
			window.clearInterval(solarInterval);
			themeObserver.disconnect();
			visibilityObserver.disconnect();
			resizeObserver.disconnect();
			stage.removeEventListener('pointerdown', onPointerDown);
			stage.removeEventListener('pointermove', onPointerMove);
			stage.removeEventListener('pointerup', endDrag);
			stage.removeEventListener('pointercancel', endDrag);
			stage.removeEventListener('pointerleave', onPointerLeave);
			stage.removeEventListener('keydown', onKeyDown);
			recenterBtn.removeEventListener('click', recenterOnBrussels);
			document.removeEventListener('visibilitychange', onVisibilityChange);
			reducedMotionQuery.removeEventListener('change', onReducedMotionChange);
			graticuleGeo.dispose();
			graticuleMat.dispose();
			landGeo.dispose();
			landMat.dispose();
			beaconGeo.dispose();
			homeRingGeo.dispose();
			beaconCoreMat.dispose();
			beaconRingMat.dispose();
			renderer.dispose();
		},
	};
}
