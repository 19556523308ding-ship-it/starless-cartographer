// Deterministic randomness: one seed, one galaxy, every run.
// The same seed always charts the same sky, so a route can be learned.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  const next = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    int: (lo, hi) => Math.floor(lo + next() * (hi - lo + 1)),
    pick: (list) => list[Math.floor(next() * list.length)],
    chance: (p) => next() < p,
  };
}

const NAME_HEADS = [
  'Vel', 'Thren', 'Ossa', 'Mir', 'Kael', 'Sor', 'Ith', 'Aurel', 'Nox',
  'Cald', 'Eska', 'Rune', 'Vey', 'Orin', 'Tess', 'Halo', 'Brin', 'Sable',
  'Quill', 'Maren', 'Ivo', 'Sel', 'Anka', 'Duro', 'Liss', 'Fen', 'Opal',
];
const NAME_TAILS = [
  'ara', 'une', 'is', 'ora', 'eth', 'ia', 'on', 'aris', 'ume', 'ek',
  'ova', 'il', 'andra', 'os', 'ine', 'ur', 'essa', 'aim', 'or', 'yth',
];
const NAME_SUFFIX = ['', '', '', ' Prime', ' Minor', ' Deep', ' Reach', ' Verge'];

export function siteName(rng, used) {
  for (let tries = 0; tries < 60; tries++) {
    const name = rng.pick(NAME_HEADS) + rng.pick(NAME_TAILS) + rng.pick(NAME_SUFFIX);
    if (!used.has(name)) {
      used.add(name);
      return name;
    }
  }
  const fallback = `Unnamed ${used.size + 1}`;
  used.add(fallback);
  return fallback;
}

export function seedFromQuery(search) {
  const params = new URLSearchParams(search);
  const raw = Number(params.get('seed'));
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 20261207;
}
