// Paper Post — main loop, flight physics, parcel drops and scoring.
// You are the city's paper-plane courier: glide rooftop to rooftop, drop each
// parcel onto the glowing pad, chain bullseyes for combo points, ride the
// thermals, and do not argue with the pigeons.

import { VIEW_W, VIEW_H, GROUND_Y, DIFFICULTIES, City, pickTarget, makeRng } from './world.js';
import { drawScene, drawMenu, drawPause, drawGameOver } from './render.js';
import { ensureAudio, toggleMute, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261220);

function fitCanvas() {
  const scale = Math.min(innerWidth / VIEW_W, innerHeight / VIEW_H);
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
  canvas.style.left = `${Math.floor((innerWidth - VIEW_W * scale) / 2)}px`;
  canvas.style.top = `${Math.floor((innerHeight - VIEW_H * scale) / 2)}px`;
  canvas.style.position = 'fixed';
}
addEventListener('resize', fitCanvas);
fitCanvas();

function loadBest() {
  try { return Number(localStorage.getItem('paper-post-best') || 0); } catch { return 0; }
}
function saveBest(value) {
  try { localStorage.setItem('paper-post-best', String(value)); } catch { /* private mode */ }
}

const state = {
  mode: 'menu',
  t: 0,
  difficultyIndex: 1,
  difficulty: DIFFICULTIES[1],
  city: new City(seed),
  rng: makeRng(seed ^ 0x9e3779b9),
  camX: 0,
  plane: { x: 320, y: 300, vx: 260, vy: 0, angle: 0 },
  target: null,
  parcels: [],
  flocks: [],
  thermals: [],
  particles: [],
  floaters: [],
  score: 0, delivered: 0, bullseyes: 0, missed: 0,
  combo: 1, bestCombo: 1,
  hull: 3, maxHull: 3, invuln: 0,
  timeLeft: 90, shiftTotal: 90,
  carrying: true, reload: 0,
  wind: 0, gust: 0, gustTimer: 4,
  phase: 0, phaseProgress: 0,
  shake: 0,
  message: '', messageUntil: 0, messageColor: '#ffffff',
  best: loadBest(),
  flockTimer: 3, thermalTimer: 2,
};

const keys = new Set();
let pointer = null;

function say(message, color = '#ffffff', seconds = 1.6) {
  state.message = message;
  state.messageColor = color;
  state.messageAt = state.t;
  state.messageUntil = state.t + seconds;
  statusEl.textContent = message;
}

function burst(x, y, color, count = 22, speed = 190) {
  for (let i = 0; i < count; i++) {
    const a = state.rng() * Math.PI * 2;
    const v = speed * (0.3 + state.rng() * 0.9);
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      r: 2.5 + state.rng() * 4, color, life: 0.9, maxLife: 0.9,
    });
  }
}

function floater(x, y, str, color = '#ffd66e', size = 34) {
  state.floaters.push({ x, y, str, color, size, life: 1.5 });
}

function newTarget() {
  if (state.target) state.target.pad = null;
  state.city.extendTo(state.plane.x + 2600);
  state.target = pickTarget(state.city, state.plane.x, state.difficulty, state.rng);
}

function startShift() {
  ensureAudio();
  state.difficulty = DIFFICULTIES[state.difficultyIndex];
  state.city = new City(seed + Math.floor(state.t * 10));
  state.rng = makeRng((seed ^ 0x51ab) + Math.floor(state.t * 100));
  state.plane = { x: 320, y: 280, vx: 270, vy: 0, angle: 0 };
  state.camX = 0;
  state.parcels = []; state.flocks = []; state.thermals = [];
  state.particles = []; state.floaters = [];
  state.score = 0; state.delivered = 0; state.bullseyes = 0; state.missed = 0;
  state.combo = 1; state.bestCombo = 1;
  state.maxHull = state.difficulty.hull;
  state.hull = state.maxHull;
  state.invuln = 0;
  state.shiftTotal = state.difficulty.shift;
  state.timeLeft = state.shiftTotal;
  state.carrying = true; state.reload = 0;
  state.wind = 0; state.gust = 0; state.gustTimer = 5;
  state.phase = 0; state.phaseProgress = 0;
  state.flockTimer = 4; state.thermalTimer = 3;
  state.mode = 'play';
  newTarget();
  say('DROP THE PARCEL ON THE GLOWING PAD!', '#ffd66e', 2.2);
}

function endShift() {
  state.mode = 'over';
  if (state.score > state.best) { state.best = state.score; saveBest(state.best); }
  if (state.delivered >= 6) sfx.fanfare(); else sfx.gameOver();
}

function dropParcel() {
  if (state.mode !== 'play' || !state.carrying) return;
  ensureAudio();
  state.carrying = false;
  state.parcels.push({
    x: state.plane.x - 4, y: state.plane.y + 24,
    vx: state.plane.vx * 0.92, vy: state.plane.vy * 0.4 + 30,
    rot: 0, chute: false, landed: false,
  });
  sfx.drop();
}

function parcelLanded(parcel) {
  const target = state.target;
  const onPad = target && parcel.x >= target.pad.x && parcel.x <= target.pad.x + target.pad.w
    && Math.abs(parcel.y - target.pad.y) < 26;
  if (onPad) {
    const centre = target.pad.x + target.pad.w / 2;
    const offset = Math.abs(parcel.x - centre) / (target.pad.w / 2);
    let base; let label; let color;
    if (offset <= 0.2) { base = 300; label = 'BULLSEYE!'; color = '#ff9a59'; state.bullseyes++; }
    else if (offset <= 0.48) { base = 180; label = 'GREAT DROP!'; color = '#ffd66e'; }
    else { base = 100; label = 'DELIVERED!'; color = '#57d9a3'; }
    const points = Math.round(base * state.combo * state.difficulty.scoreMul / 10) * 10;
    state.score += points;
    state.delivered++;
    state.timeLeft = Math.min(state.shiftTotal, state.timeLeft + 4);
    floater(parcel.x, parcel.y - 56, `+${points}`, color, 40);
    say(state.combo > 1 ? `${label} COMBO ×${state.combo}` : label, color);
    burst(parcel.x, parcel.y - 8, '#ffd66e', 26);
    burst(parcel.x, parcel.y - 8, '#57d9a3', 16, 130);
    if (offset <= 0.2) sfx.bullseye(state.combo); else sfx.delivered();
    state.combo = Math.min(9, state.combo + 1);
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    state.phaseProgress++;
    if (state.phaseProgress >= 3) {
      state.phaseProgress = 0;
      state.phase = (state.phase + 1) % 4;
      say('THE LIGHT CHANGES OVER THE CITY…', '#cfe0ff', 2);
    }
    newTarget();
  } else {
    state.missed++;
    state.combo = 1;
    floater(parcel.x, parcel.y - 44, 'MISSED', '#ff7a59', 30);
    say('MISSED — COMBO LOST', '#ff7a59');
    burst(parcel.x, parcel.y - 6, '#c98d4e', 14, 120);
    sfx.missed();
    if (target && parcel.x > target.pad.x + target.pad.w + 240) newTarget();
  }
  state.reload = 1.6;
}

function hurt(reason) {
  if (state.invuln > 0 || state.mode !== 'play') return;
  state.hull--;
  state.invuln = 1.6;
  state.shake = 14;
  state.combo = 1;
  burst(state.plane.x, state.plane.y, '#ffffff', 24, 220);
  sfx.thud();
  if (state.hull <= 0) {
    say('THE PLANE IS DOWN!', '#ff7a59', 2.4);
    endShift();
  } else {
    say(reason, '#ff7a59', 1.8);
  }
}

function spawnFlock() {
  const birds = [];
  const n = 4 + Math.floor(state.rng() * 4);
  for (let i = 0; i < n; i++) {
    birds.push({ dx: (i % 3) * 44 - 44 + state.rng() * 16, dy: Math.floor(i / 3) * 36 - 18 + state.rng() * 12 });
  }
  state.flocks.push({
    x: state.plane.x + 1500 + state.rng() * 500,
    y: 150 + state.rng() * 300,
    vx: -(90 + state.rng() * 70),
    birds,
  });
}

function spawnThermal() {
  state.thermals.push({ x: state.plane.x + 900 + state.rng() * 1100, strength: 260 + state.rng() * 140 });
}

function update(dt) {
  state.t += dt;
  state.shake = Math.max(0, state.shake - dt * 30);
  for (const p of state.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const f of state.floaters) { f.y -= 46 * dt; f.life -= dt; }
  state.floaters = state.floaters.filter((f) => f.life > 0);

  if (state.mode === 'menu') {
    // Slow scenic glide behind the menu.
    state.camX += 46 * dt;
    state.plane.x = state.camX + 430;
    state.plane.y = 300 + Math.sin(state.t * 0.9) * 42;
    state.plane.angle = Math.cos(state.t * 0.9) * 0.14;
    state.carrying = true;
    state.city.extendTo(state.camX + 2600);
    return;
  }
  if (state.mode !== 'play') return;

  const plane = state.plane;
  const diff = state.difficulty;

  // Wind: a slow base drift plus telegraphed gusts.
  state.gustTimer -= dt;
  if (state.gustTimer <= 0) {
    state.gust = (state.rng() * 2 - 1) * diff.wind;
    state.gustTimer = 4 + state.rng() * 5;
    if (Math.abs(state.gust) > 0.5) { sfx.gust(); say(state.gust > 0 ? 'TAILWIND GUST ➜' : '⬅ HEADWIND GUST', '#bfe3ff', 1.2); }
  }
  state.wind += ((Math.sin(state.t * 0.24) * 0.4 * diff.wind + state.gust) - state.wind) * Math.min(1, dt * 0.8);

  // Pitch and speed: a paper plane trades height for speed.
  let pitch = 0;
  if (keys.has('arrowup') || keys.has('w')) pitch -= 1;
  if (keys.has('arrowdown') || keys.has('s')) pitch += 1;
  if (pointer) {
    const dy = pointer.y - plane.y;
    pitch = Math.max(-1, Math.min(1, dy / 130));
  }
  let targetVx = 275 + state.wind * 130;
  if (keys.has('arrowleft') || keys.has('a')) targetVx -= 95;
  if (keys.has('arrowright') || keys.has('d')) targetVx += 120;
  plane.vx += (targetVx - plane.vx) * Math.min(1, dt * 1.6);
  plane.vy += (pitch * 265 - plane.vy) * Math.min(1, dt * 3.2);
  plane.vy += 42 * dt; // gentle sink: gliding costs height
  if (pitch < 0) plane.vx -= 26 * dt; // climbing bleeds speed
  if (pitch > 0) plane.vx += 34 * dt; // diving gains it back

  // Thermals lift the plane for free.
  for (const th of state.thermals) {
    if (Math.abs(plane.x - th.x) < 85 && plane.y > 130) {
      plane.vy -= th.strength * dt * 2.4;
      if (state.rng() < dt * 6) burst(plane.x, plane.y + 16, '#fff2c8', 2, 60);
    }
  }
  state.thermals = state.thermals.filter((th) => th.x > plane.x - 500);
  state.thermalTimer -= dt;
  if (state.thermalTimer <= 0) { spawnThermal(); state.thermalTimer = 6 + state.rng() * 6; }

  plane.x += plane.vx * dt;
  plane.y += plane.vy * dt;
  plane.angle += ((Math.atan2(plane.vy, plane.vx) * 0.82) - plane.angle) * Math.min(1, dt * 7);
  if (plane.y < 118) { plane.y = 118; plane.vy = Math.max(plane.vy, 0); }
  state.camX = plane.x - 400;
  state.city.extendTo(plane.x + 2800);
  state.invuln = Math.max(0, state.invuln - dt);

  // Roof and chimney collisions.
  const under = state.city.buildingAt(plane.x);
  if (under && plane.y > under.top - 14) {
    plane.y = under.top - 14;
    plane.vy = -190;
    hurt('SCRAPED A ROOFTOP! HULL -1');
  }
  if (plane.y > GROUND_Y - 16) {
    plane.y = GROUND_Y - 16;
    plane.vy = -230;
    hurt('CRASHED INTO THE STREET! HULL -1');
  }

  // Pigeon flocks drift toward the plane.
  state.flockTimer -= dt;
  if (state.flockTimer <= 0) {
    spawnFlock();
    state.flockTimer = (5.5 + state.rng() * 5) / diff.pigeons;
  }
  for (const flock of state.flocks) {
    flock.x += flock.vx * dt;
    flock.y += Math.sin(state.t * 1.7 + flock.x * 0.01) * 26 * dt;
    for (const bird of flock.birds) {
      const bx = flock.x + bird.dx;
      const by = flock.y + bird.dy;
      if (Math.abs(bx - plane.x) < 42 && Math.abs(by - plane.y) < 30) {
        hurt('PIGEON STRIKE! HULL -1');
        sfx.flap();
        bird.dx += 260; bird.dy -= 120;
      }
    }
  }
  state.flocks = state.flocks.filter((f) => f.x > plane.x - 700);

  // Parcels fall with drag, then a little parachute slows the last stretch.
  for (const parcel of state.parcels) {
    if (parcel.landed) continue;
    parcel.vy += 620 * dt;
    if (parcel.vy > 300 && !parcel.chute) parcel.chute = true;
    if (parcel.chute) {
      parcel.vy += (120 - parcel.vy) * Math.min(1, dt * 2.6);
      parcel.vx += ((plane.vx * 0.25 + state.wind * 90) - parcel.vx) * Math.min(1, dt * 1.4);
    }
    parcel.x += parcel.vx * dt;
    parcel.y += parcel.vy * dt;
    parcel.rot = Math.sin(state.t * 3 + parcel.x * 0.02) * 0.22;
    const roof = state.city.buildingAt(parcel.x);
    const floorY = roof ? roof.top - 6 : GROUND_Y - 8;
    if (parcel.y >= floorY) {
      parcel.y = floorY;
      parcel.landed = true;
      parcelLanded(parcel);
    }
  }
  state.parcels = state.parcels.filter((p) => p.x > plane.x - 900);

  // A target left far behind is replaced.
  if (state.target && state.target.pad.x + state.target.pad.w < plane.x - 320) {
    say('PAD LEFT BEHIND — NEW DROP ZONE AHEAD', '#bfe3ff', 1.4);
    state.combo = 1;
    newTarget();
  }

  if (!state.carrying && state.reload > 0) {
    state.reload -= dt;
    if (state.reload <= 0 && state.parcels.every((p) => p.landed)) {
      state.carrying = true;
      sfx.pickup();
      say('NEW PARCEL ABOARD', '#57d9a3', 1);
    }
  }

  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    endShift();
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - frame.last) / 1000 || 0.016);
  frame.last = now;
  update(dt);
  drawScene(ctx, state);
  if (state.mode === 'menu') drawMenu(ctx, state);
  else if (state.mode === 'pause') drawPause(ctx);
  else if (state.mode === 'over') drawGameOver(ctx, state);
  requestAnimationFrame(frame);
}
frame.last = performance.now();

addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  keys.add(key);
  ensureAudio();
  if (key === '1' || key === '2' || key === '3') {
    state.difficultyIndex = Number(key) - 1;
    state.difficulty = DIFFICULTIES[state.difficultyIndex];
    sfx.click();
  }
  if (key === 'm') say(toggleMute() ? 'SOUND OFF' : 'SOUND ON', '#cfe0ff', 0.9);
  if (state.mode === 'menu' && (key === 'enter' || key === ' ')) startShift();
  else if (state.mode === 'play') {
    if (key === ' ') dropParcel();
    if (key === 'p' || key === 'escape') state.mode = 'pause';
  } else if (state.mode === 'pause') {
    if (key === 'p' || key === 'escape') state.mode = 'play';
    if (key === 'r') startShift();
  } else if (state.mode === 'over' && (key === 'enter' || key === 'r')) startShift();
});
addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));

function pointerPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * VIEW_W,
    y: (event.clientY - rect.top) / rect.height * VIEW_H,
  };
}
canvas.addEventListener('pointerdown', (event) => {
  ensureAudio();
  pointer = pointerPos(event);
  if (state.mode === 'menu') {
    const idx = DIFFICULTIES.findIndex((d, i) => {
      const x = 190 + i * 310;
      return pointer.x >= x && pointer.x <= x + 280 && pointer.y >= 268 && pointer.y <= 400;
    });
    if (idx >= 0) { state.difficultyIndex = idx; state.difficulty = DIFFICULTIES[idx]; sfx.click(); return; }
    startShift();
  } else if (state.mode === 'play') dropParcel();
  else if (state.mode === 'over') startShift();
});
canvas.addEventListener('pointermove', (event) => { if (pointer) pointer = pointerPos(event); });
addEventListener('pointerup', () => { pointer = null; });

// Screenshot staging (?shot=menu|play|dusk|end): a real render of the game's
// own code with a lively, deterministic scene posed for the camera.
function stageShot(kind) {
  state.difficultyIndex = 1;
  state.difficulty = DIFFICULTIES[1];
  if (kind === 'menu') { state.mode = 'menu'; return; }
  startShift();
  state.score = 1840; state.delivered = 7; state.bullseyes = 3;
  state.combo = 4; state.bestCombo = 5; state.missed = 1;
  state.timeLeft = 47; state.hull = 3;
  state.plane.x = 1500; state.plane.y = 252; state.plane.vx = 300; state.plane.vy = -30;
  state.camX = state.plane.x - 400;
  state.city.extendTo(state.plane.x + 2800);
  newTarget();
  // Frame the shot so plane, pigeons and the glowing pad all share the screen.
  const padCentre = state.target.pad.x + state.target.pad.w / 2;
  state.camX = padCentre - 960;
  state.plane.x = state.camX + 400;
  state.plane.y = Math.max(238, Math.min(340, state.target.pad.y - 140));
  state.thermals = [{ x: state.plane.x + 620, strength: 320 }];
  state.flocks = [{
    x: state.plane.x + 760, y: 190, vx: -110,
    birds: [0, 1, 2, 3, 4, 5].map((i) => ({ dx: (i % 3) * 48 - 48, dy: Math.floor(i / 3) * 38 - 19 })),
  }];
  state.wind = 0.42; state.gust = 0.4;
  if (kind === 'dusk') {
    state.phase = 2;
    state.score = 3260; state.delivered = 11; state.combo = 6;
    state.carrying = false;
    const pad = state.target.pad;
    state.parcels = [{ x: pad.x + pad.w / 2 - 30, y: pad.y - 190, vx: 60, vy: 120, rot: 0.1, chute: true, landed: false }];
    say('BULLSEYE! COMBO ×6', '#ff9a59', 99);
  } else if (kind === 'end') {
    state.phase = 3;
    state.score = 4120; state.delivered = 13; state.bullseyes = 6;
    state.bestCombo = 7; state.best = 4120;
    state.mode = 'over';
  } else {
    say('DROP ON THE GLOWING PAD!', '#ffd66e', 99);
  }
  state.messageUntil = state.t + 99;
}

const shot = params.get('shot');
if (shot) stageShot(shot);
requestAnimationFrame(frame);
