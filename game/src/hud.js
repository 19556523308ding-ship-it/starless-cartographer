// The interface that fits the fiction: brass-and-glass panels for
// resources, the discovery log, the star chart, and the screens that
// bookend a voyage (title, refit choices, the end of the chart).

import { VIEW, WORLD, PALETTE, VOYAGE, SITE_KINDS } from './config.js';
import { label } from './render.js';

function panel(ctx, x, y, w, h, radius = 12) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, fraction, colour, warnAt = 0.25) {
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 13, 6); ctx.fill();
  const filled = Math.max(0, Math.min(1, fraction));
  ctx.fillStyle = filled < warnAt ? PALETTE.coral : colour;
  if (filled > 0.01) {
    ctx.beginPath(); ctx.roundRect(x, y, w * filled, 13, 6); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(180,200,255,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(x, y, w, 13, 6); ctx.stroke();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, colour, size = 13) {
  ctx.font = `500 ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = colour;
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      yy += lineHeight;
      line = word;
    } else line = trial;
  }
  if (line) { ctx.fillText(line, x, yy); yy += lineHeight; }
  return yy;
}

export function objectiveText(state) {
  if (state.mode === 'won') return 'The chart is complete. The Gate has you.';
  if (state.charted >= state.goal) return 'Chart complete — fly through the Meridian Gate.';
  const left = state.goal - state.charted;
  return `Chart ${left} more ${left === 1 ? 'site' : 'sites'}, then thread the Meridian Gate.`;
}

function drawTopBar(ctx, state) {
  panel(ctx, 14, 12, VIEW.width - 28, 52, 14);
  label(ctx, 34, 38, '✦ STARLESS CARTOGRAPHER', PALETTE.gold, 19, 'left', '800');
  label(ctx, VIEW.width / 2, 30, objectiveText(state), PALETTE.ink, 15.5, 'center', '700');
  label(ctx, VIEW.width / 2, 51,
    `Sol ${state.sol} of ${VOYAGE.solLimit} · charted ${state.charted}/${state.goal} · score ${state.score}`,
    PALETTE.dim, 12.5);
  label(ctx, VIEW.width - 34, 38, `seed ${state.galaxy.seed}`, PALETTE.faint, 12, 'right');
}

function drawResources(ctx, state) {
  const x = 14, y = 76, w = 252;
  panel(ctx, x, y, w, 196);
  label(ctx, x + 16, y + 22, 'SHIP — THE LONG PENCIL', PALETTE.cyan, 12.5, 'left', '800');
  label(ctx, x + 16, y + 48, 'Fuel', PALETTE.ink, 13.5, 'left', '700');
  label(ctx, x + w - 16, y + 48, `${Math.ceil(state.fuel)} / ${state.fuelMax}`, PALETTE.dim, 13, 'right');
  bar(ctx, x + 16, y + 60, w - 32, state.fuel / state.fuelMax, PALETTE.gold);
  label(ctx, x + 16, y + 94, 'Hull', PALETTE.ink, 13.5, 'left', '700');
  label(ctx, x + w - 16, y + 94, `${Math.ceil(state.hull)} / ${state.hullMax}`, PALETTE.dim, 13, 'right');
  bar(ctx, x + 16, y + 106, w - 32, state.hull / state.hullMax, PALETTE.mint);
  const speed = Math.round(Math.hypot(state.ship.vx, state.ship.vy));
  const rows = [
    ['Samples in hold', `${state.samples}`],
    ['Credits', `${state.credits}`],
    ['Drift speed', `${speed} m/s`],
    ['Sensor reach', `${Math.round(state.sensorRange)} km`],
  ];
  rows.forEach(([name, value], i) => {
    const yy = y + 140 + i * 0; // compact two-column grid below
    const colX = x + 16 + (i % 2) * 118;
    const rowY = y + 140 + Math.floor(i / 2) * 30;
    void yy;
    label(ctx, colX, rowY, name, PALETTE.faint, 10.5, 'left', '700');
    label(ctx, colX, rowY + 15, value, PALETTE.ink, 15, 'left', '800');
  });
}

function drawLog(ctx, state) {
  const w = 330, x = VIEW.width - w - 14, y = 76;
  panel(ctx, x, y, w, 216);
  label(ctx, x + 16, y + 22, 'DISCOVERY LOG', PALETTE.gold, 12.5, 'left', '800');
  label(ctx, x + w - 16, y + 22, `${state.charted} charted`, PALETTE.dim, 12, 'right');
  let yy = y + 40;
  const entries = state.log.slice(-3);
  if (!entries.length) {
    yy = wrapText(ctx, 'Nothing charted yet. Fly to a signal and press E to survey it.',
      x + 16, yy, w - 32, 17, PALETTE.dim, 13);
  }
  for (const entry of entries) {
    label(ctx, x + 16, yy + 7, `✦ ${entry.title}`, PALETTE.mint, 13, 'left', '800');
    yy += 16;
    yy = wrapText(ctx, entry.text, x + 16, yy, w - 32, 15.5, PALETTE.ink, 12.5);
    if (entry.note) {
      label(ctx, x + 16, yy + 6, entry.note, PALETTE.gold, 12, 'left', '700');
      yy += 17;
    }
    yy += 5;
    if (yy > y + 202) break;
  }
}

function drawMinimap(ctx, state) {
  const w = 252, h = 172, x = 14, y = VIEW.height - h - 58;
  panel(ctx, x, y, w, h);
  label(ctx, x + 14, y + 18, 'STAR CHART  (M)', PALETTE.cyan, 11.5, 'left', '800');
  const mx = x + 14, my = y + 30, mw = w - 28, mh = h - 44;
  ctx.fillStyle = 'rgba(10,16,38,0.9)';
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 8); ctx.fill();
  const toMap = (wx, wy) => ({
    x: mx + (wx / WORLD.width) * mw,
    y: my + (wy / WORLD.height) * mh,
  });
  ctx.strokeStyle = 'rgba(94,225,230,0.35)';
  ctx.setLineDash([3, 5]);
  ctx.beginPath();
  state.galaxy.lane.forEach((point, i) => {
    const p = toMap(point.x, point.y);
    if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  for (const site of state.galaxy.sites) {
    const p = toMap(site.x, site.y);
    const known = site.charted || site.kind === 'station' || site.kind === 'gate'
      || Math.hypot(site.x - state.ship.x, site.y - state.ship.y) < state.sensorRange;
    ctx.fillStyle = site.kind === 'gate' ? PALETTE.gold
      : site.charted ? PALETTE.mint
      : known ? `hsl(${site.hue}, 75%, 65%)` : 'rgba(150,165,200,0.55)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, site.kind === 'gate' ? 5 : 3.4, 0, Math.PI * 2);
    ctx.fill();
    if (state.contractId === site.id && !site.charted) {
      ctx.strokeStyle = PALETTE.gold;
      ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, Math.PI * 2); ctx.stroke();
    }
  }
  const ship = toMap(state.ship.x, state.ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = PALETTE.cyan;
  ctx.beginPath(); ctx.arc(ship.x, ship.y, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (state.waypoint) {
    const wp = toMap(state.waypoint.x, state.waypoint.y);
    ctx.strokeStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.moveTo(wp.x - 6, wp.y); ctx.lineTo(wp.x + 6, wp.y);
    ctx.moveTo(wp.x, wp.y - 6); ctx.lineTo(wp.x, wp.y + 6);
    ctx.stroke();
  }
}

function drawPrompt(ctx, state) {
  const near = state.nearSite;
  let text = 'WASD / arrows thrust · Shift boost · Space brake · click plots a course · wheel zooms · M chart';
  let colour = PALETTE.dim;
  if (state.scan) {
    text = `Surveying ${state.scan.site.name}… hold position`;
    colour = PALETTE.cyan;
  } else if (near && near.kind === 'station') {
    text = `E — dock at ${near.name}: sell samples, refuel, repair`;
    colour = PALETTE.mint;
  } else if (near && near.kind === 'gate') {
    text = state.charted >= state.goal
      ? 'The Gate is open — fly into its heart'
      : `The Gate is shut: chart ${state.goal - state.charted} more sites first`;
    colour = PALETTE.gold;
  } else if (near && !near.charted) {
    text = `E — ${SITE_KINDS[near.kind].verb.toLowerCase()} at ${near.name} (${SITE_KINDS[near.kind].label.toLowerCase()})`;
    colour = PALETTE.cyan;
  } else if (near && near.charted) {
    text = `${near.name} is charted. The log remembers it; the dark ahead does not.`;
  }
  if (state.warning) { text = state.warning; colour = PALETTE.coral; }
  panel(ctx, VIEW.width / 2 - 430, VIEW.height - 52, 860, 40, 12);
  label(ctx, VIEW.width / 2, VIEW.height - 32, text, colour, 14.5, 'center', '700');
}

function drawContract(ctx, state) {
  const site = state.galaxy.sites.find((s) => s.id === state.contractId);
  if (!site || site.charted) return;
  const w = 330, x = VIEW.width - w - 14, y = 318;
  panel(ctx, x, y, w, 62);
  label(ctx, x + 16, y + 20, '◈ COMMISSION', PALETTE.gold, 11.5, 'left', '800');
  label(ctx, x + 16, y + 42,
    `Chart ${site.name} for a ${state.contractBonus}-credit bonus`,
    PALETTE.ink, 13.5, 'left', '700');
}

export function drawHud(ctx, state) {
  drawTopBar(ctx, state);
  drawResources(ctx, state);
  drawLog(ctx, state);
  drawContract(ctx, state);
  drawMinimap(ctx, state);
  drawPrompt(ctx, state);
  if (state.banner && state.time < state.banner.until) {
    const alpha = Math.min(1, (state.banner.until - state.time) / 0.8);
    ctx.save();
    ctx.globalAlpha = alpha;
    panel(ctx, VIEW.width / 2 - 310, 120, 620, 86, 16);
    label(ctx, VIEW.width / 2, 150, state.banner.title, PALETTE.gold, 24, 'center', '800');
    label(ctx, VIEW.width / 2, 182, state.banner.text, PALETTE.ink, 14.5);
    ctx.restore();
  }
}

export function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(3, 6, 16, 0.42)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  label(ctx, VIEW.width / 2, 150, '✦', PALETTE.gold, 34, 'center', '800');
  label(ctx, VIEW.width / 2, 212, 'STARLESS CARTOGRAPHER', PALETTE.ink, 58, 'center', '800');
  label(ctx, VIEW.width / 2, 256,
    'One ship, one blank chart, and the long dark between the stars.',
    PALETTE.cyan, 19);
  const w = 760, x = VIEW.width / 2 - w / 2, y = 300;
  panel(ctx, x, y, w, 238, 18);
  const lines = [
    ['THE VOYAGE', `Chart ${state.goal} sites — planets, hulks, anomalies — then thread the Meridian Gate before sol ${VOYAGE.solLimit}.`],
    ['THE ROUTE IS THE GAME', 'Fuel and hull make every detour a decision. Ember worlds and giants refuel you; verdant seas pay in samples; anomalies pay best and bite.'],
    ['FLY', 'WASD / arrows thrust and drift · Shift boost · Space brake · E survey or dock · click plots a course · M opens the star chart.'],
  ];
  let yy = y + 34;
  for (const [head, body] of lines) {
    label(ctx, x + 36, yy, head, PALETTE.gold, 13, 'left', '800');
    yy = wrapText(ctx, body, x + 36, yy + 12, w - 72, 20, PALETTE.ink, 15.5) + 14;
  }
  const pulse = 0.72 + 0.28 * Math.sin(state.time * 3);
  ctx.save();
  ctx.globalAlpha = pulse;
  label(ctx, VIEW.width / 2, 592, 'PRESS ENTER OR CLICK TO LAUNCH', PALETTE.gold, 22, 'center', '800');
  ctx.restore();
  label(ctx, VIEW.width / 2, 628, `galaxy seed ${state.galaxy.seed} · same seed, same sky`, PALETTE.faint, 13);
}

export function drawStarChart(ctx, state) {
  ctx.fillStyle = 'rgba(3, 6, 16, 0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const x = 150, y = 84, w = VIEW.width - 300, h = VIEW.height - 168;
  panel(ctx, x, y, w, h, 18);
  label(ctx, x + 30, y + 34, 'THE STAR CHART', PALETTE.gold, 26, 'left', '800');
  label(ctx, x + w - 30, y + 34, 'M or Esc to return to the helm', PALETTE.dim, 13, 'right');
  const mx = x + 30, my = y + 58, mw = w - 60, mh = h - 96;
  ctx.fillStyle = 'rgba(8,13,34,0.95)';
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 12); ctx.fill();
  const toMap = (wx, wy) => ({
    x: mx + (wx / WORLD.width) * mw,
    y: my + (wy / WORLD.height) * mh,
  });
  for (const hazard of state.galaxy.hazards) {
    const p = toMap(hazard.x, hazard.y);
    ctx.fillStyle = hazard.kind === 'radiation'
      ? 'rgba(255,90,120,0.16)' : 'rgba(180,165,145,0.16)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, (hazard.radius / WORLD.width) * mw, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(94,225,230,0.4)';
  ctx.setLineDash([4, 7]);
  ctx.beginPath();
  state.galaxy.lane.forEach((point, i) => {
    const p = toMap(point.x, point.y);
    if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  for (const site of state.galaxy.sites) {
    const p = toMap(site.x, site.y);
    const known = site.charted || site.kind === 'station' || site.kind === 'gate'
      || Math.hypot(site.x - state.ship.x, site.y - state.ship.y) < state.sensorRange;
    ctx.fillStyle = site.kind === 'gate' ? PALETTE.gold
      : site.charted ? PALETTE.mint
      : known ? `hsl(${site.hue}, 75%, 65%)` : 'rgba(150,165,200,0.6)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, site.kind === 'gate' ? 8 : 5.5, 0, Math.PI * 2);
    ctx.fill();
    label(ctx, p.x, p.y - 16, known ? site.name : '?',
      site.charted ? PALETTE.mint : PALETTE.ink, 11.5, 'center', '700');
  }
  const ship = toMap(state.ship.x, state.ship.y);
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = PALETTE.cyan;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(ship.x, ship.y, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  label(ctx, ship.x, ship.y + 20, 'YOU', PALETTE.cyan, 11, 'center', '800');
  label(ctx, x + 30, y + h - 24,
    'Gold ring: commission target · pink shoals burn hull · dashed lane is the safe road home',
    PALETTE.dim, 12.5, 'left');
}

export const REFITS = [
  { key: '1', name: 'Long tanks', text: '+40 fuel capacity, tanks filled', apply: 'fuel' },
  { key: '2', name: 'Deep sensors', text: 'Sensor reach +45%: names resolve from farther off', apply: 'sensor' },
  { key: '3', name: 'Survey rig', text: 'Surveys finish 45% faster, +2 samples each', apply: 'rig' },
];

export function drawRefit(ctx, state) {
  ctx.fillStyle = 'rgba(3, 6, 16, 0.66)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  label(ctx, VIEW.width / 2, 168, 'REFIT AVAILABLE', PALETTE.gold, 34, 'center', '800');
  label(ctx, VIEW.width / 2, 204,
    `${state.charted} sites charted. The chart itself suggests an improvement — choose one.`,
    PALETTE.ink, 16);
  REFITS.forEach((refit, i) => {
    const w = 300, h = 190;
    const x = VIEW.width / 2 - (w * 3 + 40) / 2 + i * (w + 20);
    const y = 258;
    panel(ctx, x, y, w, h, 16);
    label(ctx, x + w / 2, y + 44, refit.key, PALETTE.cyan, 34, 'center', '800');
    label(ctx, x + w / 2, y + 88, refit.name, PALETTE.ink, 21, 'center', '800');
    wrapText(ctx, refit.text, x + 28, y + 112, w - 56, 20, PALETTE.dim, 14.5);
  });
  label(ctx, VIEW.width / 2, 506, 'Press 1, 2 or 3', PALETTE.dim, 15);
}

export function drawEnd(ctx, state) {
  ctx.fillStyle = 'rgba(3, 6, 16, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const won = state.mode === 'won';
  label(ctx, VIEW.width / 2, 176, won ? '✦ THE CHART IS COMPLETE ✦' : 'THE CHART ENDS HERE',
    won ? PALETTE.gold : PALETTE.coral, 42, 'center', '800');
  label(ctx, VIEW.width / 2, 222, state.endReason, PALETTE.ink, 17);
  const w = 620, x = VIEW.width / 2 - w / 2, y = 262;
  panel(ctx, x, y, w, 252, 18);
  const rows = [
    ['Sites charted', `${state.charted} of ${state.goal}`],
    ['Sols at sea', `${state.sol}`],
    ['Samples in hold', `${state.samples}`],
    ['Credits', `${state.credits}`],
    ['Fuel / hull remaining', `${Math.ceil(state.fuel)} / ${Math.ceil(state.hull)}`],
    ['Final score', `${state.score}`],
  ];
  rows.forEach(([name, value], i) => {
    const yy = y + 42 + i * 36;
    label(ctx, x + 44, yy, name, PALETTE.dim, 15.5, 'left', '700');
    label(ctx, x + w - 44, yy, value, PALETTE.ink, 17, 'right', '800');
  });
  const pulse = 0.72 + 0.28 * Math.sin(state.time * 3);
  ctx.save();
  ctx.globalAlpha = pulse;
  label(ctx, VIEW.width / 2, 572, 'PRESS ENTER TO CHART A NEW SKY', PALETTE.gold, 20, 'center', '800');
  ctx.restore();
}
