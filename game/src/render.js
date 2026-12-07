// Painting the voyage: nebulae, stars, planets with weather on them,
// hazards, the ship and its engine trail. Everything is drawn from
// state each frame; nothing here mutates the game.

import { VIEW, WORLD, PALETTE } from './config.js';
import { makeRng } from './random.js';

export function worldToScreen(state, x, y) {
  const { camera } = state;
  return {
    x: (x - camera.x) * camera.zoom + VIEW.width / 2,
    y: (y - camera.y) * camera.zoom + VIEW.height / 2,
  };
}
export function screenToWorld(state, x, y) {
  const { camera } = state;
  return {
    x: (x - VIEW.width / 2) / camera.zoom + camera.x,
    y: (y - VIEW.height / 2) / camera.zoom + camera.y,
  };
}

function drawBackdrop(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, '#0a1028');
  grad.addColorStop(0.55, '#070b1d');
  grad.addColorStop(1, '#04060f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  for (const nebula of state.galaxy.nebulae) {
    const p = worldToScreen(state, nebula.x, nebula.y);
    const r = nebula.r * state.camera.zoom;
    if (p.x < -r || p.y < -r || p.x > VIEW.width + r || p.y > VIEW.height + r) continue;
    const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    glow.addColorStop(0, `hsla(${nebula.hue}, 80%, 55%, ${nebula.alpha})`);
    glow.addColorStop(0.6, `hsla(${nebula.hue}, 75%, 40%, ${nebula.alpha * 0.45})`);
    glow.addColorStop(1, 'hsla(240, 80%, 30%, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const star of state.galaxy.stars) {
    // Parallax: stars drift at half the camera's pace.
    const px = (star.x - state.camera.x * 0.5) * state.camera.zoom + VIEW.width / 2;
    const py = (star.y - state.camera.y * 0.5) * state.camera.zoom + VIEW.height / 2;
    const x = ((px % (VIEW.width + 40)) + VIEW.width + 40) % (VIEW.width + 40) - 20;
    const y = ((py % (VIEW.height + 40)) + VIEW.height + 40) % (VIEW.height + 40) - 20;
    const twinkle = 0.55 + 0.45 * Math.sin(state.time * 1.7 + star.tw);
    ctx.fillStyle = star.warm
      ? `rgba(255, 224, 178, ${0.75 * twinkle})`
      : `rgba(205, 225, 255, ${0.8 * twinkle})`;
    ctx.beginPath();
    ctx.arc(x, y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // The edge of the charted dark.
  const a = worldToScreen(state, 0, 0);
  const b = worldToScreen(state, WORLD.width, WORLD.height);
  ctx.strokeStyle = 'rgba(120, 160, 255, 0.16)';
  ctx.setLineDash([6, 10]);
  ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
  ctx.setLineDash([]);
}

function drawLane(ctx, state) {
  const lane = state.galaxy.lane;
  ctx.strokeStyle = 'rgba(94, 225, 230, 0.20)';
  ctx.lineWidth = 2;
  ctx.setLineDash([3, 14]);
  ctx.beginPath();
  lane.forEach((point, i) => {
    const p = worldToScreen(state, point.x, point.y);
    if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawHazard(ctx, state, hazard) {
  const p = worldToScreen(state, hazard.x, hazard.y);
  const r = hazard.radius * state.camera.zoom;
  if (p.x < -r || p.y < -r || p.x > VIEW.width + r || p.y > VIEW.height + r) return;
  if (hazard.kind === 'radiation') {
    const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    glow.addColorStop(0, 'rgba(255, 90, 120, 0.20)');
    glow.addColorStop(1, 'rgba(255, 90, 120, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 122, 107, 0.35)';
    ctx.setLineDash([4, 8]);
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.82, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    label(ctx, p.x, p.y - r * 0.82 - 8, 'RADIATION SHOAL', 'rgba(255,150,140,0.8)', 11);
    return;
  }
  const rng = makeRng(hazard.seed);
  ctx.fillStyle = 'rgba(150, 140, 130, 0.9)';
  for (const rock of hazard.rocks) {
    const rx = p.x + rock.dx * r * 0.92;
    const ry = p.y + rock.dy * r * 0.92;
    const rr = rock.r * state.camera.zoom;
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(rock.spin + state.time * 0.05);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const wob = 0.75 + rng.next() * 0.45;
      const vx = Math.cos(ang) * rr * wob;
      const vy = Math.sin(ang) * rr * wob;
      if (i === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  label(ctx, p.x, p.y - r - 6, 'ASTEROID FIELD', 'rgba(200,190,175,0.75)', 11);
}

export function label(ctx, x, y, text, colour, size = 13, align = 'center', weight = '600') {
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(3, 6, 16, 0.75)';
  ctx.fillText(text, x + 1, y + 1);
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}

function drawPlanet(ctx, state, site, p, r) {
  const hue = site.hue;
  const rng = makeRng(site.seed);
  // Atmosphere halo.
  const halo = ctx.createRadialGradient(p.x, p.y, r * 0.8, p.x, p.y, r * 1.45);
  halo.addColorStop(0, `hsla(${hue}, 85%, 65%, 0.35)`);
  halo.addColorStop(1, `hsla(${hue}, 85%, 65%, 0)`);
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.45, 0, Math.PI * 2); ctx.fill();

  ctx.save();
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.clip();
  const body = ctx.createRadialGradient(
    p.x - r * 0.45, p.y - r * 0.45, r * 0.1, p.x, p.y, r * 1.15);
  body.addColorStop(0, `hsl(${hue}, 70%, 72%)`);
  body.addColorStop(0.55, `hsl(${hue}, 62%, 46%)`);
  body.addColorStop(1, `hsl(${hue}, 70%, 20%)`);
  ctx.fillStyle = body;
  ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);

  if (site.kind === 'giant') {
    for (let i = 0; i < 7; i++) {
      const yy = p.y - r + (i + 0.5) * (2 * r / 7);
      ctx.fillStyle = `hsla(${hue + (i % 2 ? 26 : -18)}, 65%, ${58 + (i % 3) * 8}%, 0.5)`;
      ctx.fillRect(p.x - r, yy - r / 9, r * 2, r / 4.5);
    }
    ctx.fillStyle = 'hsla(18, 85%, 60%, 0.75)';
    ctx.beginPath();
    ctx.ellipse(p.x + r * 0.3, p.y + r * 0.28, r * 0.3, r * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Continents, caps and craters, seeded per world.
    for (let i = 0; i < 9; i++) {
      const cx = p.x + rng.range(-0.75, 0.75) * r;
      const cy = p.y + rng.range(-0.75, 0.75) * r;
      const cr = rng.range(0.14, 0.42) * r;
      ctx.fillStyle = `hsla(${hue + rng.range(-30, 40)}, 55%, ${rng.range(34, 58)}%, 0.55)`;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cr, cr * rng.range(0.5, 0.9), rng.range(0, 3), 0, Math.PI * 2);
      ctx.fill();
    }
    if (site.kind === 'frost' || site.kind === 'ocean') {
      ctx.fillStyle = 'rgba(240, 250, 255, 0.85)';
      ctx.beginPath(); ctx.ellipse(p.x, p.y - r * 0.92, r * 0.55, r * 0.22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(p.x, p.y + r * 0.94, r * 0.45, r * 0.18, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (site.kind === 'ember') {
      ctx.strokeStyle = 'rgba(255, 150, 60, 0.8)';
      ctx.lineWidth = Math.max(1.5, r * 0.045);
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        let lx = p.x + rng.range(-0.7, 0.2) * r;
        let ly = p.y + rng.range(-0.6, 0.6) * r;
        ctx.moveTo(lx, ly);
        for (let s = 0; s < 4; s++) {
          lx += rng.range(0.1, 0.3) * r;
          ly += rng.range(-0.18, 0.18) * r;
          ctx.lineTo(lx, ly);
        }
        ctx.stroke();
      }
    }
    // Cloud swirls.
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = Math.max(1.2, r * 0.06);
    for (let i = 0; i < 4; i++) {
      const cy = p.y + rng.range(-0.7, 0.7) * r;
      ctx.beginPath();
      ctx.ellipse(p.x + rng.range(-0.2, 0.2) * r, cy, r * rng.range(0.4, 0.8), r * 0.1, 0, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  }
  // Night side.
  const shade = ctx.createLinearGradient(p.x - r, p.y, p.x + r, p.y);
  shade.addColorStop(0.45, 'rgba(2,4,14,0)');
  shade.addColorStop(1, 'rgba(2,4,14,0.62)');
  ctx.fillStyle = shade;
  ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
  ctx.restore();

  if (site.ringed) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-0.32);
    for (const [scale, alpha] of [[1.75, 0.5], [1.5, 0.7], [1.32, 0.4]]) {
      ctx.strokeStyle = `hsla(${hue + 30}, 70%, 78%, ${alpha})`;
      ctx.lineWidth = r * 0.09;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * scale, r * scale * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  for (let i = 0; i < site.moons; i++) {
    const ang = state.time * (0.12 + i * 0.05) + site.seed + i * 2.2;
    const dist = r * (1.7 + i * 0.45);
    const mx = p.x + Math.cos(ang) * dist;
    const my = p.y + Math.sin(ang) * dist * 0.62;
    ctx.fillStyle = '#c9d4ea';
    ctx.beginPath(); ctx.arc(mx, my, Math.max(2.5, r * 0.13), 0, Math.PI * 2); ctx.fill();
  }
}

function drawStation(ctx, state, site, p, r) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(state.time * 0.08 + site.seed);
  ctx.strokeStyle = '#9fd8c9';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(159,216,201,0.5)';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2;
    ctx.strokeStyle = '#cfe8dd';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * r * 0.3, Math.sin(ang) * r * 0.3);
    ctx.lineTo(Math.cos(ang) * r * 1.25, Math.sin(ang) * r * 1.25);
    ctx.stroke();
    ctx.fillStyle = i % 2 ? '#5ee1e6' : '#ffc857';
    ctx.beginPath();
    ctx.arc(Math.cos(ang) * r * 1.25, Math.sin(ang) * r * 1.25, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  const core = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 0.5);
  core.addColorStop(0, '#eafff5');
  core.addColorStop(1, 'rgba(94,225,230,0)');
  ctx.fillStyle = core;
  ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.5, 0, Math.PI * 2); ctx.fill();
}

function drawGate(ctx, state, site, p, r) {
  const open = state.charted >= state.goal;
  const pulse = 0.75 + 0.25 * Math.sin(state.time * 2.2);
  const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 2.1);
  glow.addColorStop(0, open ? `rgba(255,200,87,${0.5 * pulse})` : 'rgba(150,160,200,0.22)');
  glow.addColorStop(1, 'rgba(255,200,87,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(p.x, p.y, r * 2.1, 0, Math.PI * 2); ctx.fill();

  ctx.save();
  ctx.translate(p.x, p.y);
  for (const [scale, speed, width] of [[1, 0.25, 7], [0.78, -0.4, 5], [0.56, 0.6, 4]]) {
    ctx.save();
    ctx.rotate(state.time * speed);
    ctx.strokeStyle = open ? '#ffc857' : '#8b98bd';
    ctx.lineWidth = width;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, r * scale, i * 2.1, i * 2.1 + 1.55);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
  if (open) {
    const inner = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 0.5);
    inner.addColorStop(0, 'rgba(255,246,220,0.95)');
    inner.addColorStop(1, 'rgba(255,200,87,0)');
    ctx.fillStyle = inner;
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawDerelict(ctx, state, site, p, r) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(0.7 + Math.sin(state.time * 0.2 + site.seed) * 0.08);
  ctx.fillStyle = '#7d8698';
  ctx.beginPath();
  ctx.moveTo(-r * 1.5, r * 0.35);
  ctx.lineTo(-r * 0.4, -r * 0.4);
  ctx.lineTo(r * 1.3, -r * 0.25);
  ctx.lineTo(r * 1.6, r * 0.3);
  ctx.lineTo(r * 0.2, r * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#565f73';
  ctx.fillRect(-r * 0.2, -r * 0.75, r * 0.5, r * 0.5);
  const blink = Math.sin(state.time * 3 + site.seed) > 0.4;
  ctx.fillStyle = blink ? '#ff7a6b' : 'rgba(255,122,107,0.25)';
  ctx.beginPath(); ctx.arc(r * 1.35, -r * 0.1, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawAnomaly(ctx, state, site, p, r) {
  for (let i = 0; i < 3; i++) {
    const rr = r * (0.7 + i * 0.55) * (1 + 0.12 * Math.sin(state.time * 2.4 - i));
    ctx.strokeStyle = `hsla(320, 90%, ${68 - i * 8}%, ${0.75 - i * 0.2})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, rr, rr * 0.55, state.time * 0.3 + i, 0, Math.PI * 2);
    ctx.stroke();
  }
  const core = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 0.7);
  core.addColorStop(0, 'rgba(255,230,250,0.95)');
  core.addColorStop(0.4, 'rgba(255,110,200,0.55)');
  core.addColorStop(1, 'rgba(255,110,200,0)');
  ctx.fillStyle = core;
  ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.7, 0, Math.PI * 2); ctx.fill();
}

function drawSite(ctx, state, site) {
  const p = worldToScreen(state, site.x, site.y);
  const r = Math.max(9, site.radius * state.camera.zoom);
  if (p.x < -220 || p.y < -220 || p.x > VIEW.width + 220 || p.y > VIEW.height + 220) return;

  if (site.kind === 'station') drawStation(ctx, state, site, p, r);
  else if (site.kind === 'gate') drawGate(ctx, state, site, p, r);
  else if (site.kind === 'derelict') drawDerelict(ctx, state, site, p, r);
  else if (site.kind === 'anomaly') drawAnomaly(ctx, state, site, p, r);
  else drawPlanet(ctx, state, site, p, r);

  const isContract = state.contractId === site.id && !site.charted;
  if (isContract) {
    const rr = r + 16 + 4 * Math.sin(state.time * 3);
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 7]);
    ctx.beginPath(); ctx.arc(p.x, p.y, rr, state.time, state.time + Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  if (site.charted) {
    ctx.strokeStyle = 'rgba(123,241,168,0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p.x, p.y, r + 9, 0, Math.PI * 2); ctx.stroke();
    label(ctx, p.x + r + 12, p.y - r - 4, '✓', PALETTE.mint, 16, 'left', '700');
  }

  const known = site.charted || site.kind === 'station' || site.kind === 'gate'
    || Math.hypot(site.x - state.ship.x, site.y - state.ship.y) < state.sensorRange;
  const name = known ? site.name : 'Uncharted signal';
  label(ctx, p.x, p.y + r + 20, name, site.charted ? PALETTE.mint : PALETTE.ink, 14, 'center', '700');
  if (known) {
    const sub = site.kind === 'gate'
      ? (state.charted >= state.goal ? 'OPEN — fly through' : `needs ${state.goal - state.charted} more charts`)
      : site.kind === 'station' ? 'dock · trade · refuel'
      : site.charted ? 'charted' : 'uncharted';
    label(ctx, p.x, p.y + r + 38, sub, PALETTE.dim, 11.5);
  }
}

function drawWaypoint(ctx, state) {
  if (!state.waypoint) return;
  const from = worldToScreen(state, state.ship.x, state.ship.y);
  const to = worldToScreen(state, state.waypoint.x, state.waypoint.y);
  ctx.strokeStyle = 'rgba(255,200,87,0.75)';
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 8]);
  ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = PALETTE.gold;
  ctx.beginPath(); ctx.arc(to.x, to.y, 11 + 3 * Math.sin(state.time * 4), 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(to.x - 16, to.y); ctx.lineTo(to.x + 16, to.y);
  ctx.moveTo(to.x, to.y - 16); ctx.lineTo(to.x, to.y + 16);
  ctx.stroke();
  const dist = Math.hypot(state.waypoint.x - state.ship.x, state.waypoint.y - state.ship.y);
  const fuelGuess = Math.max(1, Math.round(dist / 95));
  label(ctx, to.x, to.y - 30, `course plotted · ≈${fuelGuess} fuel`, PALETTE.gold, 12.5);
}

export function drawShip(ctx, state) {
  const ship = state.ship;
  const p = worldToScreen(state, ship.x, ship.y);
  // Velocity vector: where the drift is taking you.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 24) {
    ctx.strokeStyle = 'rgba(94,225,230,0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 6]);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + ship.vx * 0.55 * state.camera.zoom, p.y + ship.vy * 0.55 * state.camera.zoom);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flame = (ship.boosting ? 34 : 22) * (0.85 + 0.3 * Math.sin(state.time * 31));
    const grad = ctx.createLinearGradient(-14, 0, -14 - flame, 0);
    grad.addColorStop(0, 'rgba(255,240,200,0.95)');
    grad.addColorStop(0.4, 'rgba(255,160,70,0.8)');
    grad.addColorStop(1, 'rgba(255,90,60,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-13, -6);
    ctx.lineTo(-14 - flame, 0);
    ctx.lineTo(-13, 6);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a long cartographer's needle with swept fins.
  const hull = ctx.createLinearGradient(0, -12, 0, 12);
  hull.addColorStop(0, '#f4f7ff');
  hull.addColorStop(0.5, '#aebedd');
  hull.addColorStop(1, '#5f7196');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(26, 0);
  ctx.lineTo(6, -8);
  ctx.lineTo(-16, -17);
  ctx.lineTo(-11, -4);
  ctx.lineTo(-15, 0);
  ctx.lineTo(-11, 4);
  ctx.lineTo(-16, 17);
  ctx.lineTo(6, 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,60,0.65)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#ffc857';
  ctx.beginPath();
  ctx.moveTo(26, 0); ctx.lineTo(10, -4.5); ctx.lineTo(10, 4.5);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#123a5e';
  ctx.beginPath(); ctx.ellipse(7, 0, 6.5, 3.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#bdf3ff';
  ctx.beginPath(); ctx.ellipse(8.5, -1, 3.4, 1.7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  if (state.scan) {
    const rr = 44 + state.scan.progress * 120;
    ctx.strokeStyle = `rgba(94,225,230,${0.85 - state.scan.progress * 0.5})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(p.x, p.y, rr * 0.62, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawParticles(ctx, state) {
  for (const particle of state.particles) {
    const p = worldToScreen(state, particle.x, particle.y);
    const alpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.colour.replace('A', String(alpha.toFixed(3)));
    ctx.beginPath();
    ctx.arc(p.x, p.y, particle.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const floater of state.floaters) {
    const p = worldToScreen(state, floater.x, floater.y);
    label(ctx, p.x, p.y - floater.rise, floater.text, floater.colour, 15, 'center', '700');
  }
}

export function drawScene(ctx, state) {
  drawBackdrop(ctx, state);
  drawLane(ctx, state);
  for (const hazard of state.galaxy.hazards) drawHazard(ctx, state, hazard);
  const sorted = [...state.galaxy.sites].sort((a, b) => a.radius - b.radius);
  for (const site of sorted) drawSite(ctx, state, site);
  drawWaypoint(ctx, state);
  drawParticles(ctx, state);
  drawShip(ctx, state);
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255, 240, 210, ${Math.min(0.5, state.flash)})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  if (state.hurtFlash > 0) {
    ctx.fillStyle = `rgba(255, 70, 60, ${Math.min(0.32, state.hurtFlash)})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}
