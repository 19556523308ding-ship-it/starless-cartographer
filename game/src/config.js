// Shared numbers and colours for Starless Cartographer.
// One place to tune the voyage: world size, ship feel, and the palette
// every renderer module paints with.

export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 4400, height: 3200 };

export const SHIP = {
  thrust: 260,          // px/s^2 while a thrust key is held
  boostMultiplier: 1.9, // Shift: faster, thirstier
  brakeDamping: 2.6,    // Space: strong retro burn
  driftDamping: 0.12,   // space is not quite frictionless here
  maxSpeed: 430,
  turnRate: 9,          // how fast the nose swings to the thrust vector
  fuelPerSecond: 2.1,   // at plain thrust
  boostFuelPerSecond: 5.2,
};

export const VOYAGE = {
  chartGoal: 12,        // sites to chart before the Gate will open
  solSeconds: 26,       // one ship-day of game time
  solLimit: 40,         // the Gate drifts shut after this many sols
  scanRange: 190,       // px from a site centre where E works
  scanSeconds: 1.25,    // channel time for one survey
  startFuel: 100,
  startHull: 100,
  startCredits: 60,
};

export const PALETTE = {
  ink: '#e8eefc',
  dim: '#93a5c9',
  faint: '#5d6f96',
  gold: '#ffc857',
  cyan: '#5ee1e6',
  mint: '#7bf1a8',
  coral: '#ff7a6b',
  violet: '#b388ff',
  panel: 'rgba(8, 13, 30, 0.82)',
  panelEdge: 'rgba(120, 160, 255, 0.35)',
};

// What a survey can find. Each kind pays out differently, so the route
// you plot is a real decision: fuel worlds pull you one way, sample
// worlds another, and the strange ones pay best and bite hardest.
export const SITE_KINDS = {
  verdant:  { label: 'Verdant world',   verb: 'Survey biosphere',  hue: 145 },
  ocean:    { label: 'Ocean world',     verb: 'Sound the deep',    hue: 205 },
  ember:    { label: 'Ember world',     verb: 'Skim the caldera',  hue: 18 },
  frost:    { label: 'Frost world',     verb: 'Core the ice',      hue: 195 },
  desert:   { label: 'Dust world',      verb: 'Walk the erg',      hue: 38 },
  giant:    { label: 'Gas giant',       verb: 'Ride the bands',    hue: 275 },
  derelict: { label: 'Derelict hulk',   verb: 'Board the hulk',    hue: 45 },
  anomaly:  { label: 'Signal anomaly',  verb: 'Listen closely',    hue: 320 },
  station:  { label: 'Waystation',      verb: 'Dock and trade',    hue: 160 },
  gate:     { label: 'The Meridian Gate', verb: 'Thread the Gate', hue: 52 },
};

export const DISCOVERY_LINES = {
  verdant: [
    'Canopy oceans of green; the air smells of rain that has not fallen.',
    'Migrating forests walk the dawn line. We chart their road.',
    'Spores light the night side like a second, slower aurora.',
  ],
  ocean: [
    'One sea, no shore. Something vast turns beneath the hull.',
    'Tide clocks in the deep keep a time older than the star.',
    'Biolume reefs spell patterns no current explains.',
  ],
  ember: [
    'Lava rivers braid the dark side; the caldera breathes.',
    'Obsidian plains ring like bells under the landing struts.',
    'Ash falls upward here. The log records it without comment.',
  ],
  frost: [
    'Ice spires sing at a pitch the hull answers.',
    'Frozen geysers hold whole summers in blue suspension.',
    'Beneath the crust: warm water, and lights that move.',
  ],
  desert: [
    'Dunes the size of counties, migrating one grain at a time.',
    'A buried road runs straight for nine hundred kilometres.',
    'Glass fields where lightning once argued with the sand.',
  ],
  giant: [
    'Storms wider than worlds; the bands hum in chords.',
    'A moonlet rides the ring gap like a bead on a wire.',
    'Auroras at both poles, answering each other.',
  ],
  derelict: [
    'No crew, no damage. Dinner still warm in the galley.',
    'The log ends mid-sentence, dated tomorrow.',
    'Salvage: charts of a sky that no longer matches this one.',
  ],
  anomaly: [
    'The signal repeats our own call-sign, eleven seconds early.',
    'Compass needles agree on a direction that is not north.',
    'For one heartbeat the stars arrange into a sentence.',
  ],
  station: [
    'Docked. Coffee, gossip, and a fair price for samples.',
    'The dockmaster stamps our chart and wishes us dark skies.',
  ],
  gate: [
    'The Meridian Gate opens like an eye deciding to see.',
  ],
};
