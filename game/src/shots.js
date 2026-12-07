// Screenshot staging: ?shot=cover|scan|chart|refit|title puts the
// voyage into a real, playable state worth photographing — same code,
// same galaxy, just further along the chart than a fresh launch.

import { SITE_KINDS } from './config.js';
import { discoveryLine } from './world.js';

function chartQuietly(state, site, note) {
  if (site.charted) return;
  site.charted = true;
  site.discovery = discoveryLine(site);
  state.charted += 1;
  state.log.push({
    title: `${site.name} — ${SITE_KINDS[site.kind].label}`,
    text: site.discovery,
    note,
  });
}

function chartSome(state, count, avoidId = -1) {
  const notes = ['+5 samples, hull patched', 'salvage sold for 62 credits',
    '+22 fuel skimmed', '+4 samples, +9 fuel', '+7 impossible samples',
    '+18 fuel skimmed', '+6 samples, hull patched', '+3 samples, +11 fuel'];
  const candidates = state.galaxy.sites
    .filter((s) => s.kind !== 'station' && s.kind !== 'gate' && s.id !== avoidId)
    .sort((a, b) => Math.hypot(a.x - state.ship.x, a.y - state.ship.y)
      - Math.hypot(b.x - state.ship.x, b.y - state.ship.y));
  for (const site of candidates) {
    if (state.charted >= count) break;
    chartQuietly(state, site, notes[state.charted % notes.length]);
  }
}

function richestNeighbourhood(state, kinds) {
  let best = null;
  let bestScore = -1;
  for (const site of state.galaxy.sites) {
    if (!kinds.includes(site.kind)) continue;
    let score = site.ringed ? 2.2 : 0;
    for (const hazard of state.galaxy.hazards) {
      if (Math.hypot(hazard.x - site.x, hazard.y - site.y) < hazard.radius + 260) score -= 6;
    }
    for (const other of state.galaxy.sites) {
      const dist = Math.hypot(other.x - site.x, other.y - site.y);
      if (other !== site && dist < 1050) score += 1050 / (dist + 160);
    }
    if (score > bestScore) { bestScore = score; best = site; }
  }
  return best;
}

function poseShip(state, site, dx, dy, angle) {
  state.ship.x = site.x + dx;
  state.ship.y = site.y + dy;
  state.ship.vx = Math.cos(angle) * 150;
  state.ship.vy = Math.sin(angle) * 150;
  state.ship.angle = angle;
  state.ship.thrusting = true;
  state.ship.boosting = false;
  state.camera.x = site.x + dx * 0.35;
  state.camera.y = site.y + dy * 0.35 - 70;
  state.camera.zoom = 0.82;
}

function setResources(state, fuel, hull, samples, credits, sol) {
  state.fuel = fuel;
  state.hull = hull;
  state.samples = samples;
  state.credits = credits;
  state.sol = sol;
  state.score = state.charted * 120 + samples * 15 + credits;
}

export function stageShot(state, shot, helpers) {
  state.mode = 'play';
  if (shot === 'title') {
    const site = richestNeighbourhood(state, ['giant', 'verdant', 'ocean']);
    poseShip(state, site, -330, 210, -0.55);
    state.mode = 'title';
    return;
  }
  if (shot === 'cover') {
    const site = richestNeighbourhood(state, ['giant', 'verdant', 'ocean', 'frost']);
    poseShip(state, site, -300, 190, -0.56);
    chartSome(state, 7, site.id);
    setResources(state, 68, 84, 14, 132, 14);
    const target = state.galaxy.sites.find(
      (s) => !s.charted && s.id !== site.id && s.kind !== 'station' && s.kind !== 'gate');
    if (target) {
      state.contractId = target.id;
      state.contractBonus = 74;
      state.waypoint = { x: target.x, y: target.y };
    }
    state.banner = {
      title: `✦ ${site.name} in sensor range`,
      text: 'Press E to survey — the log is waiting for its next entry.',
      until: state.time + 999,
    };
    helpers.burst(state.ship.x - 30, state.ship.y + 26, 'rgba(255,170,80,A)', 26, 120);
    return;
  }
  if (shot === 'scan') {
    const site = richestNeighbourhood(state, ['anomaly', 'derelict'])
      || richestNeighbourhood(state, ['ember', 'desert']);
    poseShip(state, site, -210, 130, -0.55);
    chartSome(state, 5, site.id);
    setResources(state, 54, 71, 11, 96, 11);
    state.scan = { site, progress: 0.05, tick: 0 };
    state.nearSite = site;
    state.banner = {
      title: `Surveying ${site.name}`,
      text: discoveryLine(site),
      until: state.time + 999,
    };
    helpers.burst(site.x, site.y, 'rgba(255,140,220,A)', 34, 160);
    return;
  }
  if (shot === 'chart') {
    const site = richestNeighbourhood(state, ['verdant', 'ocean', 'giant']);
    poseShip(state, site, -260, 170, -0.5);
    chartSome(state, 8);
    setResources(state, 61, 88, 9, 154, 17);
    state.mode = 'map';
    return;
  }
  if (shot === 'refit') {
    const site = richestNeighbourhood(state, ['station', 'verdant', 'ocean']);
    poseShip(state, site, -280, 180, -0.55);
    chartSome(state, 8);
    setResources(state, 47, 79, 16, 118, 16);
    state.mode = 'refit';
    return;
  }
  if (shot === 'end') {
    const gate = state.galaxy.gate;
    poseShip(state, gate, -240, 150, -0.55);
    chartSome(state, 12);
    setResources(state, 38, 76, 18, 210, 23);
    state.mode = 'won';
    state.endReason = 'Twelve sites charted, one Gate threaded. The dark has names now, and they are yours.';
    state.score += Math.round(state.fuel + state.hull) * 2;
  }
}
