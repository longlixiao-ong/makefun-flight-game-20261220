// World generation for Paper Post: a seeded, endless rooftop city.
// Buildings stream past in world coordinates; the plane flies right forever.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 668;

export const DIFFICULTIES = [
  { id: 'breeze', name: 'BREEZE', blurb: 'Gentle wind, wide pads, 3 hull', wind: 0.35, padScale: 1.25, hull: 3, shift: 100, pigeons: 0.5, scoreMul: 1 },
  { id: 'trade', name: 'TRADE WIND', blurb: 'Real gusts, normal pads, 3 hull', wind: 0.8, padScale: 1.0, hull: 3, shift: 90, pigeons: 1.0, scoreMul: 1.5 },
  { id: 'storm', name: 'STORM POST', blurb: 'Rain, hard gusts, narrow pads, 2 hull', wind: 1.35, padScale: 0.78, hull: 2, shift: 85, pigeons: 1.5, scoreMul: 2.2 },
];

// Day phases the shift cycles through as parcels land.
export const PHASES = [
  { name: 'DAWN SHIFT', skyTop: '#2e3a67', skyMid: '#e8836b', skyLow: '#f7c873', sun: '#ffd98a', far: '#4a4a72', near: '#33304f', roof: '#262238', lit: 0.45 },
  { name: 'MORNING', skyTop: '#3d7ac8', skyMid: '#7db8e8', skyLow: '#cfe9f7', sun: '#fff3b0', far: '#7d94b8', near: '#4c5a78', roof: '#39445e', lit: 0.12 },
  { name: 'GOLDEN HOUR', skyTop: '#51356e', skyMid: '#d95f43', skyLow: '#f2a65a', sun: '#ffb347', far: '#5d4468', near: '#3c2f4a', roof: '#2c2238', lit: 0.6 },
  { name: 'NIGHT POST', skyTop: '#0b1026', skyMid: '#1c2450', skyLow: '#33407a', sun: '#e8ecff', far: '#232a4a', near: '#171d36', roof: '#10142a', lit: 0.9 },
];

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function rng() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const ROOF_PROPS = ['chimney', 'tank', 'antenna', 'ac', 'garden', 'pigeons'];

export function makeBuilding(rng, x) {
  const w = 150 + rng() * 170;
  const h = 150 + rng() * 300;
  const top = GROUND_Y - h;
  const windows = [];
  const cols = Math.max(2, Math.floor(w / 34));
  const rows = Math.max(2, Math.floor(h / 42));
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      windows.push({ dx: 14 + c * ((w - 28) / Math.max(1, cols - 1 || 1)), dy: 26 + r * 40, litSeed: rng() });
    }
  }
  const prop = ROOF_PROPS[Math.floor(rng() * ROOF_PROPS.length)];
  return {
    x, w, h, top, windows, prop,
    propX: 24 + rng() * Math.max(10, w - 70),
    hueShift: rng(),
    pad: null,
  };
}

export class City {
  constructor(seed) {
    this.rng = makeRng(seed);
    this.buildings = [];
    this.nextX = -200;
    this.extendTo(2400);
  }

  extendTo(worldX) {
    while (this.nextX < worldX) {
      const b = makeBuilding(this.rng, this.nextX);
      this.buildings.push(b);
      this.nextX += b.w + 26 + this.rng() * 90;
    }
    this.buildings = this.buildings.filter((b) => b.x + b.w > worldX - 3200);
  }

  buildingAt(worldX) {
    return this.buildings.find((b) => worldX >= b.x && worldX <= b.x + b.w) || null;
  }
}

// Pick the next delivery target: a rooftop a good glide ahead of the plane.
export function pickTarget(city, planeX, difficulty, rng) {
  const ahead = city.buildings.filter((b) => b.x > planeX + 520 && b.x < planeX + 1900 && b.w > 170);
  const pool = ahead.length ? ahead : city.buildings.filter((b) => b.x > planeX + 420);
  if (!pool.length) return null;
  const b = pool[Math.floor(rng() * pool.length)];
  const padW = Math.min(b.w - 36, 150 * difficulty.padScale);
  const padX = b.x + (b.w - padW) / 2;
  b.pad = { x: padX, w: padW, y: b.top };
  return b;
}
