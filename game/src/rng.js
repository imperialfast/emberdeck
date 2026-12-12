// One seeded stream per run: the same seed reproduces the same deck, the
// same enemies and the same card offers, so every screenshot scene is a
// deterministic function of its seed.

// xorshift32 with a folded seed — 32-bit state, uniform enough for card
// games, trivially reproducible in any JS engine.
export function makeStream(seed) {
  let s = (seed ^ 0x9e3779b9) >>> 0;
  if (s === 0) s = 0x854c93a9;
  return function next() {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export function makeRng(seed) {
  const next = makeStream(seed);
  const int = (n) => Math.floor(next() * n);
  const pick = (arr) => arr[Math.floor(next() * arr.length)];
  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = int(i + 1);
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }
  return { next, int, pick, shuffle };
}
