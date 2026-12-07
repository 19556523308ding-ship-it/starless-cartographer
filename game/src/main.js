// Starless Cartographer — the voyage itself.
// Thrust and drift across a seeded galaxy, survey what you find,
// mind the fuel gauge, and thread the Meridian Gate with a full chart.

import { VIEW, WORLD, SHIP, VOYAGE, SITE_KINDS } from './config.js';
import { generateGalaxy, discoveryLine, surveyYield } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { drawScene, screenToWorld } from './render.js';
import { drawHud, drawTitle, drawStarChart, drawRefit, drawEnd, REFITS } from './hud.js';
import { seedFromQuery } from './random.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
document.getElementById('fallback').remove();
const input = createInput(canvas);
const audio = createAudio();
const params = new URLSearchParams(window.location.search);

function newVoyage(seed) {
  const galaxy = generateGalaxy(seed);
  const state = {
    mode: 'title', // title | play | map | refit | won | lost
    galaxy,
    goal: VOYAGE.chartGoal,
    time: 0,
    sol: 1,
    solClock: 0,
    ship: {
      x: galaxy.home.x + 130, y: galaxy.home.y - 90,
      vx: 0, vy: 0, angle: -0.7, thrusting: false, boosting: false,
    },
    camera: { x: galaxy.home.x + 130, y: galaxy.home.y - 90, zoom: 0.82 },
    fuel: VOYAGE.startFuel, fuelMax: VOYAGE.startFuel,
    hull: VOYAGE.startHull, hullMax: VOYAGE.startHull,
    samples: 0, credits: VOYAGE.startCredits,
    charted: 0, score: 0,
    sensorRange: 1150,
    scanSpeed: 1, sampleBonus: 0,
    scan: null, nearSite: null, waypoint: null,
    contractId: -1, contractBonus: 0,
    log: [], particles: [], floaters: [],
    banner: null, warning: '', endReason: '',
    flash: 0, hurtFlash: 0, strandedClock: 0, refitsTaken: 0,
    shot: params.get('shot') || '',
  };
  pickContract(state);
  return state;
}

let state = newVoyage(seedFromQuery(window.location.search));
if (state.shot) stageShot(state, state.shot, { completeSurvey, addLog, burst });

function addLog(title, text, note = '') {
  state.log.push({ title, text, note });
  if (state.log.length > 14) state.log.shift();
}

function banner(title, text, seconds = 3.4) {
  state.banner = { title, text, until: state.time + seconds };
}

function burst(x, y, colour, count = 42, speed = 190) {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const v = speed * (0.25 + Math.random() * 0.95);
    state.particles.push({
      x, y,
      vx: Math.cos(ang) * v, vy: Math.sin(ang) * v,
      r: 1.6 + Math.random() * 2.6,
      life: 0.9 + Math.random() * 0.9, maxLife: 1.8,
      colour,
    });
  }
}

function floater(x, y, text, colour = '#ffc857') {
  state.floaters.push({ x, y, text, colour, rise: 0, life: 2.2 });
}

function pickContract(s) {
  const candidates = s.galaxy.sites.filter(
    (site) => !site.charted && site.kind !== 'station' && site.kind !== 'gate');
  if (!candidates.length) { s.contractId = -1; return; }
  candidates.sort((a, b) =>
    Math.hypot(a.x - s.ship.x, a.y - s.ship.y)
    - Math.hypot(b.x - s.ship.x, b.y - s.ship.y));
  const pick = candidates[Math.min(2, candidates.length - 1)];
  s.contractId = pick.id;
  s.contractBonus = 45 + Math.round(
    Math.hypot(pick.x - s.ship.x, pick.y - s.ship.y) / 55);
}

function recomputeScore() {
  state.score = state.charted * 120 + state.samples * 15 + state.credits
    + (state.mode === 'won' ? Math.round(state.fuel + state.hull) * 2 : 0);
}

function completeSurvey(site) {
  site.charted = true;
  state.charted += 1;
  const gained = surveyYield(site);
  if (gained.samples > 0) gained.samples += state.sampleBonus;
  state.fuel = Math.min(state.fuelMax, Math.max(0, state.fuel + gained.fuel));
  state.hull = Math.min(state.hullMax, Math.max(0, state.hull + gained.hull));
  state.samples += gained.samples;
  state.credits += gained.credits;
  site.discovery = discoveryLine(site);
  let note = gained.note;
  if (state.contractId === site.id) {
    state.credits += state.contractBonus;
    note += ` · commission +${state.contractBonus} credits`;
    pickContract(state);
  }
  addLog(`${site.name} — ${SITE_KINDS[site.kind].label}`, site.discovery, note);
  banner(`✦ ${site.name} charted`, `${site.discovery} (${note})`);
  burst(site.x, site.y, 'rgba(123,241,168,A)', 46, 210);
  floater(site.x, site.y - site.radius - 26, note, '#7bf1a8');
  state.flash = Math.max(state.flash, 0.22);
  audio.discovery();
  recomputeScore();
  if (state.charted === 4 || state.charted === 8) {
    state.mode = 'refit';
  } else if (state.charted === state.goal) {
    banner('✦ THE CHART IS COMPLETE', 'The Meridian Gate stands open. Fly through it.', 5);
    audio.gate();
  }
}

function dockAt(station) {
  const sold = state.samples;
  const saleValue = sold * 18;
  state.credits += saleValue;
  state.samples = 0;
  const fuelWanted = Math.ceil(state.fuelMax - state.fuel);
  const fuelBought = Math.min(fuelWanted, state.credits * 2);
  state.credits -= Math.ceil(fuelBought / 2);
  state.fuel += fuelBought;
  const hullWanted = Math.ceil(state.hullMax - state.hull);
  const hullFixed = Math.min(hullWanted, state.credits * 2);
  state.credits -= Math.ceil(hullFixed / 2);
  state.hull += hullFixed;
  const parts = [];
  if (sold) parts.push(`sold ${sold} samples for ${saleValue}`);
  if (fuelBought) parts.push(`+${fuelBought} fuel`);
  if (hullFixed) parts.push(`hull +${hullFixed}`);
  const summary = parts.length ? parts.join(' · ') : 'tanks full, hold empty, nothing to mend';
  addLog(station.name, discoveryLine(station), summary);
  banner(`⚓ Docked at ${station.name}`, summary);
  burst(station.x, station.y, 'rgba(94,225,230,A)', 30, 150);
  audio.dock();
  recomputeScore();
}

function endVoyage(won, reason) {
  state.mode = won ? 'won' : 'lost';
  state.endReason = reason;
  state.scan = null;
  recomputeScore();
  if (won) { audio.gate(); burst(state.ship.x, state.ship.y, 'rgba(255,200,87,A)', 90, 300); }
  else audio.lost();
}

function applyRefit(refit) {
  if (refit.apply === 'fuel') {
    state.fuelMax += 40;
    state.fuel = state.fuelMax;
  } else if (refit.apply === 'sensor') {
    state.sensorRange = Math.round(state.sensorRange * 1.45);
  } else if (refit.apply === 'rig') {
    state.scanSpeed *= 1.45;
    state.sampleBonus += 2;
  }
  state.refitsTaken += 1;
  state.mode = 'play';
  banner(`Refit installed: ${refit.name}`, refit.text);
  audio.upgrade();
}

function nearestSite() {
  let best = null;
  let bestDist = Infinity;
  for (const site of state.galaxy.sites) {
    const dist = Math.hypot(site.x - state.ship.x, site.y - state.ship.y)
      - site.radius;
    if (dist < bestDist) { bestDist = dist; best = site; }
  }
  return bestDist <= VOYAGE.scanRange ? best : null;
}

function handlePresses() {
  for (const key of input.drainPressed()) {
    audio.unlock();
    if (state.mode === 'title' && (key === 'enter' || key === ' ')) {
      state.mode = 'play';
      banner('The chart is blank', 'Survey 12 sites. Mind the fuel. The Gate is far.');
    } else if ((state.mode === 'won' || state.mode === 'lost') && key === 'enter') {
      const seed = state.galaxy.seed + 1;
      state = newVoyage(seed);
      state.mode = 'play';
    } else if (state.mode === 'refit' && ['1', '2', '3'].includes(key)) {
      applyRefit(REFITS[Number(key) - 1]);
    } else if (state.mode === 'play' && key === 'm') {
      state.mode = 'map';
    } else if (state.mode === 'map' && (key === 'm' || key === 'escape' || key === 'enter')) {
      state.mode = 'play';
    } else if (state.mode === 'play' && key === 'e' && state.nearSite && !state.scan) {
      const site = state.nearSite;
      if (site.kind === 'station') dockAt(site);
      else if (site.kind !== 'gate' && !site.charted) {
        state.scan = { site, progress: 0, tick: 0 };
      }
    }
  }
  const click = input.takeClick();
  if (click) {
    audio.unlock();
    if (state.mode === 'title') {
      state.mode = 'play';
      banner('The chart is blank', 'Survey 12 sites. Mind the fuel. The Gate is far.');
    } else if (state.mode === 'play') {
      const world = screenToWorld(state, click.x, click.y);
      let target = {
        x: Math.max(40, Math.min(WORLD.width - 40, world.x)),
        y: Math.max(40, Math.min(WORLD.height - 40, world.y)),
      };
      for (const site of state.galaxy.sites) {
        if (Math.hypot(site.x - world.x, site.y - world.y) < site.radius + 70) {
          target = { x: site.x, y: site.y };
          break;
        }
      }
      state.waypoint = target;
    }
  }
  const wheel = input.takeWheel();
  if (wheel && state.mode === 'play') {
    state.camera.zoom = Math.max(0.5, Math.min(1.2,
      state.camera.zoom * (wheel > 0 ? 0.9 : 1.11)));
  }
}

function updateShip(dt) {
  const ship = state.ship;
  const thrust = input.thrustVector();
  const wantsThrust = (thrust.x !== 0 || thrust.y !== 0) && state.fuel > 0;
  ship.boosting = wantsThrust && input.held.has('shift');
  ship.thrusting = wantsThrust;
  if (wantsThrust) {
    const power = SHIP.thrust * (ship.boosting ? SHIP.boostMultiplier : 1);
    ship.vx += thrust.x * power * dt;
    ship.vy += thrust.y * power * dt;
    state.fuel = Math.max(0, state.fuel
      - (ship.boosting ? SHIP.boostFuelPerSecond : SHIP.fuelPerSecond) * dt);
    const targetAngle = Math.atan2(thrust.y, thrust.x);
    let diff = targetAngle - ship.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ship.angle += diff * Math.min(1, SHIP.turnRate * dt);
    if (Math.random() < 0.75) {
      state.particles.push({
        x: ship.x - Math.cos(ship.angle) * 18,
        y: ship.y - Math.sin(ship.angle) * 18,
        vx: -Math.cos(ship.angle) * 120 + (Math.random() - 0.5) * 40,
        vy: -Math.sin(ship.angle) * 120 + (Math.random() - 0.5) * 40,
        r: 2 + Math.random() * 2.4, life: 0.55, maxLife: 0.55,
        colour: 'rgba(255,170,80,A)',
      });
    }
  }
  // Gentle gravity from gas giants: a slingshot if you are clever,
  // a slow trap if you are not.
  for (const site of state.galaxy.sites) {
    if (site.kind !== 'giant') continue;
    const dx = site.x - ship.x;
    const dy = site.y - ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist > site.radius && dist < 520) {
      const pull = 26000 / (dist * dist) * 60;
      ship.vx += (dx / dist) * pull * dt;
      ship.vy += (dy / dist) * pull * dt;
    }
  }
  const braking = input.held.has(' ');
  const damping = braking ? SHIP.brakeDamping : SHIP.driftDamping;
  const keep = Math.exp(-damping * dt);
  ship.vx *= keep;
  ship.vy *= keep;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = ship.vx / speed * SHIP.maxSpeed;
    ship.vy = ship.vy / speed * SHIP.maxSpeed;
  }
  ship.x = Math.max(30, Math.min(WORLD.width - 30, ship.x + ship.vx * dt));
  ship.y = Math.max(30, Math.min(WORLD.height - 30, ship.y + ship.vy * dt));
  audio.setThrust(ship.thrusting ? (ship.boosting ? 1 : 0.55) : 0);
}

function updateHazards(dt) {
  state.warning = '';
  for (const hazard of state.galaxy.hazards) {
    const dist = Math.hypot(hazard.x - state.ship.x, hazard.y - state.ship.y);
    if (dist > hazard.radius) continue;
    const rate = hazard.kind === 'radiation' ? 3.2 : 2.1;
    state.hull = Math.max(0, state.hull - rate * dt);
    state.hurtFlash = Math.max(state.hurtFlash, 0.14);
    state.warning = hazard.kind === 'radiation'
      ? '⚠ Radiation shoal — hull is cooking. Burn clear!'
      : '⚠ Asteroid field — hull taking hits. Thread out or brake!';
    if (Math.random() < dt * 2) audio.alarm();
  }
  if (state.fuel <= 0 && !state.warning) {
    state.warning = '⚠ Tanks dry. Drift, pray, or pay for a tow.';
  } else if (state.fuel < 18 && !state.warning) {
    state.warning = 'Fuel low — ember worlds, giants and waystations refuel you.';
  }
}

function updateScan(dt) {
  if (!state.scan) return;
  const site = state.scan.site;
  const dist = Math.hypot(site.x - state.ship.x, site.y - state.ship.y) - site.radius;
  if (dist > VOYAGE.scanRange + 60) {
    state.scan = null;
    banner('Survey broken off', 'You drifted out of range. The site keeps its secret.');
    return;
  }
  state.scan.progress += dt * state.scanSpeed / VOYAGE.scanSeconds;
  const tick = Math.floor(state.scan.progress * 6);
  if (tick !== state.scan.tick) {
    state.scan.tick = tick;
    audio.scanTick(tick);
  }
  if (state.scan.progress >= 1) {
    state.scan = null;
    completeSurvey(site);
  }
}

function update(dt) {
  state.time += dt;
  state.flash = Math.max(0, state.flash - dt * 0.7);
  state.hurtFlash = Math.max(0, state.hurtFlash - dt * 0.9);
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= Math.exp(-1.4 * dt);
    particle.vy *= Math.exp(-1.4 * dt);
    particle.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const floater of state.floaters) {
    floater.rise += dt * 34;
    floater.life -= dt;
  }
  state.floaters = state.floaters.filter((f) => f.life > 0);

  handlePresses();
  if (state.mode !== 'play') {
    // The sky still breathes behind title, chart and refit screens.
    state.camera.x += (state.ship.x - state.camera.x) * Math.min(1, dt * 2);
    state.camera.y += (state.ship.y - state.camera.y) * Math.min(1, dt * 2);
    return;
  }

  state.solClock += dt;
  if (state.solClock >= VOYAGE.solSeconds) {
    state.solClock -= VOYAGE.solSeconds;
    state.sol += 1;
    if (state.sol > VOYAGE.solLimit) {
      endVoyage(false, 'Sol 40 came and went. The Gate drifted shut on an unfinished chart.');
      return;
    }
  }

  updateShip(dt);
  updateHazards(dt);
  state.nearSite = nearestSite();
  updateScan(dt);

  // Camera: lead the ship a little toward its drift.
  const leadX = state.ship.x + state.ship.vx * 0.35;
  const leadY = state.ship.y + state.ship.vy * 0.35;
  state.camera.x += (leadX - state.camera.x) * Math.min(1, dt * 3.2);
  state.camera.y += (leadY - state.camera.y) * Math.min(1, dt * 3.2);

  if (state.waypoint
    && Math.hypot(state.waypoint.x - state.ship.x, state.waypoint.y - state.ship.y) < 46) {
    state.waypoint = null;
  }

  const gate = state.galaxy.gate;
  if (state.charted >= state.goal
    && Math.hypot(gate.x - state.ship.x, gate.y - state.ship.y) < gate.radius + 26) {
    endVoyage(true, 'Twelve sites charted, one Gate threaded. The dark has names now, and they are yours.');
    return;
  }
  if (state.hull <= 0) {
    endVoyage(false, 'The hull gave out among unnamed stars. The chart washes up somewhere, unsigned.');
    return;
  }
  const speed = Math.hypot(state.ship.vx, state.ship.vy);
  if (state.fuel <= 0 && speed < 14
    && (!state.nearSite || state.nearSite.kind !== 'station')) {
    state.strandedClock += dt;
    if (state.strandedClock > 3) {
      if (state.credits >= 40) {
        state.credits -= 40;
        state.fuel = 34;
        state.strandedClock = 0;
        banner('Tow paid', 'A salvage tug drags you clear and sells you 34 fuel for 40 credits.');
        addLog('Salvage tow', 'Expensive, graceless, alive.', '-40 credits, +34 fuel');
      } else {
        endVoyage(false, 'Tanks dry, hold empty, no one answering. The Long Pencil becomes a derelict with a good story.');
      }
    }
  } else {
    state.strandedClock = 0;
  }
  recomputeScore();
}

function draw() {
  drawScene(ctx, state);
  if (state.mode === 'title') drawTitle(ctx, state);
  else {
    drawHud(ctx, state);
    if (state.mode === 'map') drawStarChart(ctx, state);
    else if (state.mode === 'refit') drawRefit(ctx, state);
    else if (state.mode === 'won' || state.mode === 'lost') drawEnd(ctx, state);
  }
}

let last = performance.now();
let frames = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  frames += 1;
  if (state.shot && frames >= 4) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small handle for play-testing in the console; harmless in play.
window.__starless = { get state() { return state; } };
void VIEW;
