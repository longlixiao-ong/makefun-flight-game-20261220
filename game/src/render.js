// All drawing for Paper Post: sky phases, the rooftop city, the paper plane,
// delivery pads, pigeons, thermals, HUD and the menu / settlement screens.

import { VIEW_W, VIEW_H, GROUND_Y, PHASES, DIFFICULTIES } from './world.js';

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function drawSky(ctx, state) {
  const phase = PHASES[state.phase];
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, phase.skyTop);
  grad.addColorStop(0.55, phase.skyMid);
  grad.addColorStop(1, phase.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Sun (or moon on the night shift) with a soft halo.
  const sunX = 1050 - (state.camX * 0.01) % 60;
  const sunY = state.phase === 3 ? 120 : 150;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  halo.addColorStop(0, 'rgba(255,240,200,0.55)');
  halo.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = phase.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, state.phase === 3 ? 34 : 46, 0, Math.PI * 2);
  ctx.fill();
  if (state.phase === 3) {
    ctx.fillStyle = phase.skyTop;
    ctx.beginPath();
    ctx.arc(sunX + 16, sunY - 8, 30, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 90; i++) {
      const sx = hash(i * 3 + 1) * VIEW_W;
      const sy = hash(i * 7 + 2) * 340;
      ctx.fillStyle = `rgba(255,255,255,${0.35 + hash(i) * 0.6})`;
      ctx.fillRect(sx, sy, 2.4, 2.4);
    }
  }

  // Parallax clouds.
  ctx.fillStyle = state.phase === 3 ? 'rgba(40,48,90,0.85)' : 'rgba(255,255,255,0.82)';
  for (let i = 0; i < 9; i++) {
    const speed = 0.12 + (i % 3) * 0.07;
    const cx = ((hash(i * 13) * 1800 - state.camX * speed) % 1560 + 1560) % 1560 - 140;
    const cy = 56 + hash(i * 29) * 210;
    const s = 0.7 + hash(i * 5) * 0.9;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74 * s, 24 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 46 * s, cy + 6 * s, 52 * s, 19 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 50 * s, cy + 8 * s, 46 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far skyline silhouette.
  ctx.fillStyle = phase.far;
  const base = Math.floor(state.camX * 0.35 / 120);
  for (let i = -1; i < 13; i++) {
    const idx = base + i;
    const bx = i * 120 - (state.camX * 0.35) % 120;
    const bh = 170 + hash(idx) * 260;
    ctx.fillRect(bx, GROUND_Y - bh, 104, bh);
    if (hash(idx + 50) > 0.6) ctx.fillRect(bx + 44, GROUND_Y - bh - 34, 8, 34);
  }
}

function drawRoofProp(ctx, b, sx, phase, t) {
  const px = sx + b.propX;
  const py = b.top;
  ctx.fillStyle = phase.roof;
  if (b.prop === 'chimney') {
    ctx.fillRect(px, py - 44, 26, 44);
    ctx.fillRect(px - 3, py - 50, 32, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 3; i++) {
      const puffY = py - 62 - ((t * 22 + i * 26) % 70);
      ctx.beginPath();
      ctx.arc(px + 13 + Math.sin(t + i) * 6, puffY, 7 + i * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (b.prop === 'tank') {
    ctx.fillRect(px, py - 52, 44, 40);
    ctx.beginPath();
    ctx.moveTo(px - 4, py - 52); ctx.lineTo(px + 22, py - 72); ctx.lineTo(px + 48, py - 52);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(px + 4, py - 12, 6, 12); ctx.fillRect(px + 34, py - 12, 6, 12);
  } else if (b.prop === 'antenna') {
    ctx.fillRect(px + 10, py - 78, 4, 78);
    ctx.fillRect(px - 8, py - 66, 40, 3);
    ctx.fillRect(px - 2, py - 50, 28, 3);
    ctx.fillStyle = Math.sin(t * 4) > 0 ? '#ff5a5a' : '#8a2f2f';
    ctx.beginPath(); ctx.arc(px + 12, py - 82, 5, 0, Math.PI * 2); ctx.fill();
  } else if (b.prop === 'ac') {
    ctx.fillRect(px, py - 30, 52, 30);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px + 26, py - 15, 10, 0, Math.PI * 2); ctx.stroke();
  } else if (b.prop === 'garden') {
    ctx.fillStyle = '#3f7d4e';
    ctx.fillRect(px - 6, py - 16, 76, 16);
    ctx.fillStyle = '#57a866';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(px + 4 + i * 15, py - 20 - hash(b.x + i) * 8, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // A row of resting pigeons.
    for (let i = 0; i < 4; i++) drawPigeon(ctx, px + i * 20, py - 8, 0.75, t + i, true);
  }
}

export function drawPigeon(ctx, x, y, scale, t, resting = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const flap = resting ? 0 : Math.sin(t * 18) * 0.85;
  ctx.fillStyle = '#8d99b5';
  ctx.beginPath(); ctx.ellipse(0, 0, 15, 8.5, -0.15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6d7a99';
  ctx.save();
  ctx.rotate(-0.5 - flap);
  ctx.beginPath(); ctx.ellipse(-2, -8, 15, 5, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#aeb9d4';
  ctx.beginPath(); ctx.arc(13, -6, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3f9d74';
  ctx.beginPath(); ctx.arc(10, -3, 4.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2a65a';
  ctx.beginPath();
  ctx.moveTo(18, -6); ctx.lineTo(25, -4); ctx.lineTo(18, -2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#22263a';
  ctx.beginPath(); ctx.arc(14.5, -7.5, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d6884';
  ctx.beginPath();
  ctx.moveTo(-13, -2); ctx.lineTo(-26, -7); ctx.lineTo(-24, 3); ctx.lineTo(-13, 4);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawBuilding(ctx, b, state) {
  const phase = PHASES[state.phase];
  const sx = b.x - state.camX;
  if (sx + b.w < -60 || sx > VIEW_W + 60) return;
  const shade = 0.9 + b.hueShift * 0.25;
  ctx.fillStyle = phase.near;
  ctx.globalAlpha = shade;
  ctx.fillRect(sx, b.top, b.w, b.h);
  ctx.globalAlpha = 1;
  ctx.fillStyle = phase.roof;
  ctx.fillRect(sx - 4, b.top - 8, b.w + 8, 12);
  for (const win of b.windows) {
    const lit = win.litSeed < phase.lit;
    ctx.fillStyle = lit ? '#ffd98a' : 'rgba(16,20,38,0.55)';
    ctx.fillRect(sx + win.dx - 7, b.top + win.dy, 14, 19);
  }
  drawRoofProp(ctx, b, sx, phase, state.t);

  if (b.pad && state.target === b) {
    const pad = b.pad;
    const px = pad.x - state.camX;
    const pulse = 0.72 + Math.sin(state.t * 5) * 0.28;
    // Beacon of light so the target reads from far away.
    const beam = ctx.createLinearGradient(0, pad.y - 340, 0, pad.y);
    beam.addColorStop(0, 'rgba(255,214,110,0)');
    beam.addColorStop(1, `rgba(255,214,110,${0.34 * pulse})`);
    ctx.fillStyle = beam;
    ctx.fillRect(px + pad.w / 2 - 26, pad.y - 340, 52, 340);
    // Concentric landing rings: gold centre is the bullseye.
    const rings = [
      [pad.w / 2, '#e8f4ff'], [pad.w * 0.34, '#57b6e8'], [pad.w * 0.2, '#ffd66e'], [pad.w * 0.09, '#ff7a59'],
    ];
    for (const [half, color] of rings) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(px + pad.w / 2, pad.y - 3, half, Math.max(5, half * 0.24), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Mailbox flag at the pad edge.
    ctx.fillStyle = '#2f6fb2';
    rr(ctx, px + pad.w - 6, pad.y - 34, 30, 22, 5); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px + pad.w + 1, pad.y - 27, 16, 9);
    ctx.fillStyle = '#ff5a5a';
    ctx.fillRect(px + pad.w + 20, pad.y - 44, 4, 14);
    ctx.beginPath();
    ctx.moveTo(px + pad.w + 24, pad.y - 44);
    ctx.lineTo(px + pad.w + 38, pad.y - 39);
    ctx.lineTo(px + pad.w + 24, pad.y - 34);
    ctx.closePath(); ctx.fill();
  }
}

export function drawPlane(ctx, state) {
  const p = state.plane;
  const x = p.x - state.camX;
  const y = p.y;
  // Soft shadow on the rooftops below helps judge the drop.
  const below = state.city.buildingAt(p.x);
  if (below && below.top > y) {
    const closeness = Math.max(0, 1 - (below.top - y) / 520);
    ctx.fillStyle = `rgba(10,12,28,${0.1 + closeness * 0.28})`;
    ctx.beginPath();
    ctx.ellipse(x, below.top + 6, 34 - closeness * 8, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(p.angle);
  if (state.invuln > 0 && Math.floor(state.t * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  // Paper plane: folded wings with a warm underside.
  ctx.fillStyle = '#f4f7ff';
  ctx.beginPath();
  ctx.moveTo(44, 0); ctx.lineTo(-34, -20); ctx.lineTo(-16, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c9d6f2';
  ctx.beginPath();
  ctx.moveTo(44, 0); ctx.lineTo(-16, 0); ctx.lineTo(-30, 18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(44, 0); ctx.lineTo(-20, -4); ctx.lineTo(-8, 6); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,90,140,0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(44, 0); ctx.lineTo(-16, 0); ctx.stroke();
  // Red postal stripe + tiny stamp.
  ctx.fillStyle = '#e84a4a';
  ctx.beginPath();
  ctx.moveTo(26, -6); ctx.lineTo(6, -1.5); ctx.lineTo(8, 2.5); ctx.lineTo(30, -1);
  ctx.closePath(); ctx.fill();
  ctx.restore();

  if (state.carrying) {
    drawParcel(ctx, x - 4, y + 22 + Math.sin(state.t * 3) * 2, 0.9, Math.sin(state.t * 2.2) * 0.14);
    ctx.strokeStyle = 'rgba(40,44,70,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 4, y + 6); ctx.lineTo(x - 4, y + 13); ctx.stroke();
  }
}

export function drawParcel(ctx, x, y, scale, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#c98d4e';
  rr(ctx, -15, -11, 30, 22, 3); ctx.fill();
  ctx.fillStyle = '#a96f35';
  ctx.fillRect(-15, -3, 30, 5);
  ctx.fillRect(-3, -11, 6, 22);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(3, -9, 10, 8);
  ctx.fillStyle = '#e84a4a';
  ctx.fillRect(9, -9, 4, 4);
  ctx.restore();
}

function drawThermals(ctx, state) {
  for (const th of state.thermals) {
    const x = th.x - state.camX;
    if (x < -120 || x > VIEW_W + 120) continue;
    ctx.strokeStyle = 'rgba(255,244,200,0.75)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const yy = GROUND_Y - 40 - ((state.t * 90 + i * 130) % 520);
      const sway = Math.sin(state.t * 2.4 + i * 1.7) * 16;
      ctx.beginPath();
      ctx.arc(x + sway, yy, 20 + i * 4, Math.PI * 0.15, Math.PI * 1.25);
      ctx.stroke();
    }
    text(ctx, 'THERMAL ↑', x, GROUND_Y - 24, 17, 'rgba(255,244,200,0.95)', 'center');
  }
}

function drawHud(ctx, state) {
  // Top bar.
  ctx.fillStyle = 'rgba(14,18,38,0.72)';
  rr(ctx, 18, 14, VIEW_W - 36, 76, 16); ctx.fill();
  text(ctx, 'SCORE', 42, 36, 17, '#9fb4dd');
  text(ctx, String(state.score), 42, 66, 36, '#ffffff');
  text(ctx, 'DELIVERED', 268, 36, 17, '#9fb4dd');
  text(ctx, `${state.delivered} 📦`, 268, 66, 32, '#ffd66e');
  text(ctx, 'COMBO', 470, 36, 17, '#9fb4dd');
  text(ctx, state.combo > 1 ? `×${state.combo} 🔥` : '×1', 470, 66, 32, state.combo > 1 ? '#ff9a59' : '#ffffff');
  text(ctx, PHASES[state.phase].name, 640, 36, 17, '#9fb4dd', 'center');
  const windArrow = state.wind >= 0 ? '➜' : '⬅';
  const gustNote = Math.abs(state.gust) > 0.45 ? ' GUST!' : '';
  text(ctx, `WIND ${windArrow} ${Math.abs(state.wind * 10).toFixed(0)}${gustNote}`, 640, 66, 26,
    gustNote ? '#ff9a59' : '#bfe3ff', 'center');
  text(ctx, 'HULL', 880, 36, 17, '#9fb4dd');
  for (let i = 0; i < state.maxHull; i++) {
    ctx.save();
    ctx.translate(896 + i * 42, 66);
    ctx.globalAlpha = i < state.hull ? 1 : 0.22;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(17, 0); ctx.lineTo(-13, -9); ctx.lineTo(-6, 0); ctx.lineTo(-13, 9);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  text(ctx, 'SHIFT LEFT', 1064, 36, 17, '#9fb4dd');
  const secs = Math.max(0, Math.ceil(state.timeLeft));
  text(ctx, `${secs}s`, 1064, 66, 34, secs <= 10 ? '#ff7a59' : '#ffffff');
  // Time bar under the HUD.
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  rr(ctx, 18, 96, VIEW_W - 36, 8, 4); ctx.fill();
  ctx.fillStyle = secs <= 10 ? '#ff7a59' : '#57d9a3';
  rr(ctx, 18, 96, (VIEW_W - 36) * Math.max(0, state.timeLeft / state.shiftTotal), 8, 4); ctx.fill();

  // Carrying / reload indicator, bottom left.
  ctx.fillStyle = 'rgba(14,18,38,0.72)';
  rr(ctx, 18, VIEW_H - 64, 430, 48, 12); ctx.fill();
  if (state.carrying) {
    drawParcel(ctx, 52, VIEW_H - 40, 1, 0);
    text(ctx, 'SPACE / CLICK — DROP PARCEL', 84, VIEW_H - 39, 21, '#ffffff');
  } else if (state.reload > 0) {
    text(ctx, `NEXT PARCEL IN ${state.reload.toFixed(1)}s…`, 42, VIEW_H - 39, 21, '#ffd66e');
  } else {
    text(ctx, 'PARCEL AWAY — WATCH IT LAND!', 42, VIEW_H - 39, 21, '#bfe3ff');
  }
  text(ctx, 'W/S or ↑/↓ pitch · A/D brake/boost · P pause · M mute', VIEW_W - 24, VIEW_H - 40, 18, 'rgba(255,255,255,0.85)', 'right', 600);

  // Off-screen target arrow.
  if (state.target) {
    const tx = state.target.pad.x + state.target.pad.w / 2 - state.camX;
    if (tx > VIEW_W - 70) {
      const bob = Math.sin(state.t * 4) * 6;
      ctx.fillStyle = '#ffd66e';
      ctx.beginPath();
      ctx.moveTo(VIEW_W - 34, 170 + bob);
      ctx.lineTo(VIEW_W - 78, 146 + bob);
      ctx.lineTo(VIEW_W - 78, 194 + bob);
      ctx.closePath(); ctx.fill();
      text(ctx, 'DROP ZONE', VIEW_W - 86, 170 + bob, 19, '#ffd66e', 'right');
    }
  }

  if (state.message && state.t < state.messageUntil) {
    const age = state.t - (state.messageAt || 0);
    const pop = 1 + 0.32 * Math.max(0, 1 - age / 0.28);
    ctx.save();
    ctx.translate(VIEW_W / 2, 168);
    ctx.scale(pop, pop);
    text(ctx, state.message, 0, 0, 46, state.messageColor || '#ffffff', 'center');
    ctx.restore();
  }
}

export function drawScene(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawSky(ctx, state);
  drawThermals(ctx, state);
  for (const b of state.city.buildings) drawBuilding(ctx, b, state);
  // Street with tiny cars far below.
  ctx.fillStyle = 'rgba(12,14,30,0.9)';
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  for (let i = 0; i < 7; i++) {
    const carX = ((hash(i * 31) * 1600 - state.camX * 1.0 - state.t * (40 + i * 9)) % 1500 + 1500) % 1500 - 110;
    ctx.fillStyle = ['#e84a4a', '#57b6e8', '#ffd66e', '#e8f4ff'][i % 4];
    rr(ctx, carX, GROUND_Y + 18, 44, 14, 5); ctx.fill();
    ctx.fillStyle = '#fff6c8';
    ctx.fillRect(carX + 40, GROUND_Y + 22, 6, 5);
  }
  for (const parcel of state.parcels) {
    drawParcel(ctx, parcel.x - state.camX, parcel.y, 1, parcel.rot);
    if (parcel.chute) {
      ctx.fillStyle = '#ff7a59';
      ctx.beginPath();
      ctx.arc(parcel.x - state.camX, parcel.y - 26, 24, Math.PI, 0);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(parcel.x - state.camX - 22, parcel.y - 24); ctx.lineTo(parcel.x - state.camX - 8, parcel.y - 10);
      ctx.moveTo(parcel.x - state.camX + 22, parcel.y - 24); ctx.lineTo(parcel.x - state.camX + 8, parcel.y - 10);
      ctx.stroke();
    }
  }
  for (const flock of state.flocks) {
    flock.birds.forEach((bird, i) => {
      drawPigeon(ctx, flock.x + bird.dx - state.camX, flock.y + bird.dy + Math.sin(state.t * 3 + i) * 5, 1.05, state.t + i * 0.37);
    });
  }
  drawPlane(ctx, state);
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x - state.camX, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    text(ctx, f.str, f.x - state.camX, f.y, f.size, f.color, 'center');
  }
  ctx.globalAlpha = 1;
  if (state.difficulty.id === 'storm' && state.mode === 'play') drawRain(ctx, state);
  ctx.restore();
  if (state.mode === 'play' || state.mode === 'pause') drawHud(ctx, state);
}

function drawRain(ctx, state) {
  ctx.strokeStyle = 'rgba(190,220,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 90; i++) {
    const rx = ((hash(i * 17) * VIEW_W + state.t * 260) % VIEW_W);
    const ry = ((hash(i * 23) * VIEW_H + state.t * 620) % VIEW_H);
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 7, ry + 22);
  }
  ctx.stroke();
}

export function drawMenu(ctx, state) {
  ctx.fillStyle = 'rgba(12,16,36,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, '✈ PAPER POST', VIEW_W / 2, 118, 92, '#ffffff', 'center');
  text(ctx, 'Rooftop courier — glide the paper plane, drop parcels on the glowing pads', VIEW_W / 2, 182, 27, '#ffe9b8', 'center', 700);
  text(ctx, 'Bullseye the gold ring for combo points · ride thermals · dodge pigeons & chimneys', VIEW_W / 2, 220, 22, '#cfe0ff', 'center', 600);

  DIFFICULTIES.forEach((d, i) => {
    const x = 190 + i * 310;
    const y = 268;
    const selected = state.difficultyIndex === i;
    ctx.fillStyle = selected ? 'rgba(255,214,110,0.95)' : 'rgba(20,26,52,0.88)';
    rr(ctx, x, y, 280, 132, 18); ctx.fill();
    if (selected) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; rr(ctx, x, y, 280, 132, 18); ctx.stroke(); }
    text(ctx, `${i + 1} · ${d.name}`, x + 140, y + 36, 30, selected ? '#33304f' : '#ffffff', 'center');
    text(ctx, d.blurb, x + 140, y + 74, 18, selected ? '#5a4a2a' : '#b9c8e8', 'center', 600);
    text(ctx, `score ×${d.scoreMul}`, x + 140, y + 104, 19, selected ? '#8a5a1a' : '#ffd66e', 'center');
  });

  ctx.fillStyle = 'rgba(14,18,38,0.82)';
  rr(ctx, 290, 438, 700, 150, 18); ctx.fill();
  text(ctx, 'HOW TO FLY', VIEW_W / 2, 468, 24, '#ffd66e', 'center');
  text(ctx, 'W/S or ↑/↓ — pitch      A/D — brake / boost      mouse hold — steer', VIEW_W / 2, 504, 22, '#ffffff', 'center', 600);
  text(ctx, 'SPACE or CLICK — drop parcel      P — pause      M — mute', VIEW_W / 2, 538, 22, '#ffffff', 'center', 600);
  const pulse = 0.75 + Math.sin(state.t * 4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'Press ENTER or click to start the shift', VIEW_W / 2, 636, 32, '#57d9a3', 'center');
  ctx.globalAlpha = 1;
  if (state.best > 0) text(ctx, `Best shift: ${state.best}`, VIEW_W / 2, 678, 20, '#cfe0ff', 'center', 600);
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(12,16,36,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'PAUSED', VIEW_W / 2, 300, 72, '#ffffff', 'center');
  text(ctx, 'P or ESC to keep flying · R to restart the shift', VIEW_W / 2, 372, 26, '#cfe0ff', 'center', 600);
}

export function gradeFor(state) {
  const per = state.delivered ? state.score / state.delivered : 0;
  if (state.delivered >= 12 && per >= 260) return 'S — Postmaster General!';
  if (state.delivered >= 9) return 'A — First-class courier';
  if (state.delivered >= 6) return 'B — Reliable rounds';
  if (state.delivered >= 3) return 'C — Still learning the roofs';
  return 'D — The pigeons win today';
}

export function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(12,16,36,0.68)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, state.hull <= 0 ? 'PLANE DOWN!' : 'SHIFT COMPLETE', VIEW_W / 2, 132, 76, '#ffffff', 'center');
  text(ctx, gradeFor(state), VIEW_W / 2, 198, 34, '#ffd66e', 'center');
  ctx.fillStyle = 'rgba(20,26,52,0.92)';
  rr(ctx, 390, 244, 500, 252, 20); ctx.fill();
  const rows = [
    ['Final score', String(state.score)],
    ['Parcels delivered', String(state.delivered)],
    ['Bullseyes', String(state.bullseyes)],
    ['Best combo', `×${state.bestCombo}`],
    ['Missed drops', String(state.missed)],
    ['Best shift ever', String(Math.max(state.best, state.score))],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, 440, 282 + i * 38, 24, '#b9c8e8', 'left', 600);
    text(ctx, value, 840, 282 + i * 38, 27, '#ffffff', 'right');
  });
  const pulse = 0.75 + Math.sin(state.t * 4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'ENTER / click — fly another shift · 1/2/3 — change difficulty', VIEW_W / 2, 566, 27, '#57d9a3', 'center');
  ctx.globalAlpha = 1;
}
