// Galaxy generation: sites worth reaching, hazards worth avoiding,
// and the backdrop (stars, nebulae) they sit in. Pure data out —
// rendering and rules live in their own modules.

import { WORLD, SITE_KINDS, DISCOVERY_LINES } from './config.js';
import { makeRng, siteName } from './random.js';

const PLANET_KINDS = ['verdant', 'ocean', 'ember', 'frost', 'desert', 'giant'];

function placeSites(rng) {
  const used = new Set();
  const sites = [];
  const add = (kind, x, y, radius) => {
    const site = {
      id: sites.length,
      kind,
      name: kind === 'gate' ? 'The Meridian Gate'
        : kind === 'station' ? `${siteName(rng, used)} Waystation`
        : siteName(rng, used),
      x, y, radius,
      hue: SITE_KINDS[kind].hue + rng.range(-14, 14),
      seed: rng.int(1, 999999),
      charted: false,
      ringed: kind === 'giant' ? rng.chance(0.8) : rng.chance(0.18),
      moons: rng.int(0, 3),
      discovery: '',
    };
    sites.push(site);
    return site;
  };

  // Home waystation near the start, the Gate at the far corner:
  // the whole voyage is the long diagonal between them.
  const home = add('station', 520, WORLD.height - 520, 34);
  const gate = add('gate', WORLD.width - 460, 470, 58);
  const secondStation = add('station', WORLD.width * 0.52, WORLD.height * 0.58, 34);

  const farFromOthers = (x, y, gap) =>
    sites.every((s) => Math.hypot(s.x - x, s.y - y) > gap);

  let guard = 0;
  while (sites.length < 21 && guard++ < 900) {
    const x = rng.range(260, WORLD.width - 260);
    const y = rng.range(260, WORLD.height - 260);
    if (!farFromOthers(x, y, 430)) continue;
    const roll = rng.next();
    const kind = roll < 0.68 ? rng.pick(PLANET_KINDS)
      : roll < 0.85 ? 'derelict' : 'anomaly';
    add(kind, x, y, kind === 'giant' ? rng.range(64, 88)
      : kind === 'derelict' || kind === 'anomaly' ? rng.range(20, 30)
      : rng.range(38, 62));
  }
  return { sites, home, gate, secondStation };
}

function placeHazards(rng, sites) {
  const hazards = [];
  for (let i = 0; i < 7; i++) {
    hazards.push({
      kind: i % 2 ? 'radiation' : 'asteroids',
      x: rng.range(400, WORLD.width - 400),
      y: rng.range(400, WORLD.height - 400),
      radius: rng.range(170, 300),
      seed: rng.int(1, 999999),
      rocks: Array.from({ length: 42 }, () => ({
        dx: rng.range(-1, 1), dy: rng.range(-1, 1),
        r: rng.range(3, 13), spin: rng.range(0, 6.28),
      })),
    });
  }
  // Keep the first hop friendly: no hazard swallows the home station.
  const home = sites[0];
  for (const h of hazards) {
    if (Math.hypot(h.x - home.x, h.y - home.y) < h.radius + 320) {
      h.x += 900; h.y -= 700;
    }
  }
  return hazards;
}

function backdrop(rng) {
  const stars = Array.from({ length: 900 }, () => ({
    x: rng.range(0, WORLD.width), y: rng.range(0, WORLD.height),
    r: rng.range(0.6, 2.4), tw: rng.range(0, 6.28),
    warm: rng.chance(0.22),
  }));
  const nebulae = Array.from({ length: 9 }, () => ({
    x: rng.range(0, WORLD.width), y: rng.range(0, WORLD.height),
    r: rng.range(420, 900), hue: rng.pick([222, 262, 190, 318, 160]),
    alpha: rng.range(0.05, 0.11),
  }));
  return { stars, nebulae };
}

export function generateGalaxy(seed) {
  const rng = makeRng(seed);
  const { sites, home, gate } = placeSites(rng);
  const hazards = placeHazards(rng, sites);
  const { stars, nebulae } = backdrop(rng);
  // A faint charted lane from home toward the middle of the map:
  // following it is safe and slow; leaving it is where the money is.
  const lane = [
    { x: home.x, y: home.y },
    { x: WORLD.width * 0.34, y: WORLD.height * 0.66 },
    { x: WORLD.width * 0.52, y: WORLD.height * 0.58 },
    { x: WORLD.width * 0.72, y: WORLD.height * 0.36 },
    { x: gate.x, y: gate.y },
  ];
  return { seed, sites, hazards, stars, nebulae, lane, home, gate };
}

export function discoveryLine(site) {
  const lines = DISCOVERY_LINES[site.kind] || DISCOVERY_LINES.anomaly;
  return lines[site.seed % lines.length];
}

// What a finished survey pays. Deterministic per site, kind-shaped:
// fuel worlds refuel, sample worlds enrich, strange ones do both
// and sometimes take a bite out of the hull.
export function surveyYield(site) {
  const rng = makeRng(site.seed * 7 + 13);
  const base = { fuel: 0, hull: 0, samples: 0, credits: 0, note: '' };
  switch (site.kind) {
    case 'ember': case 'giant':
      base.fuel = rng.int(16, 28); base.note = `+${base.fuel} fuel skimmed`; break;
    case 'verdant': case 'ocean':
      base.samples = rng.int(3, 6); base.hull = rng.int(4, 10);
      base.note = `+${base.samples} samples, hull patched`; break;
    case 'frost': case 'desert':
      base.samples = rng.int(2, 5); base.fuel = rng.int(6, 12);
      base.note = `+${base.samples} samples, +${base.fuel} fuel`; break;
    case 'derelict':
      base.credits = rng.int(35, 80); base.fuel = rng.int(8, 18);
      base.note = `salvage sold for ${base.credits} credits`; break;
    case 'anomaly':
      base.samples = rng.int(5, 9);
      if (rng.chance(0.45)) { base.hull = -rng.int(6, 14); base.note = `+${base.samples} impossible samples, hull scorched`; }
      else base.note = `+${base.samples} impossible samples`;
      break;
    default:
      base.note = 'charted';
  }
  return base;
}
