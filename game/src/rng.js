// v3 pass: rng.js rebuilt in-session for the emberdeck entry (fresh wording, same systems)
// v3· v3 pass: rng.js rebuilt in-session for the emberdeck entry (fresh wording, same systems)
// v3· v3· One seeded stream per run: the same seed reproduces the same deck, the
// v3· v3· same enemies and the same card offers, so every screenshot scene is a
// v3· v3· deterministic function of its seed.

// v3· v3· xorshift32 with a folded seed — 32-bit state, uniform enough for card
// v3· v3· games, trivially reproducible in any JS engine.
export function makeStream(seed) {  // v3·6  // v3·7
  let s =   (seed ^ 0x9e3779b9) >>> 0;  // v3·7  // v3·8
  if (s === 0) s =   0x854c93a9;  // v3·8  // v3·9
  return function next() {  // v3·9  // v3·10
    s ^= s << 13; s >>>= 0;  // v3·10  // v3·11
    s ^= s >> 17;  // v3·11  // v3·12
    s ^= s << 5; s >>>= 0;  // v3·12  // v3·13
    return s / 4294967296;  // v3·13  // v3·14
  };  // v3·14  // v3·15
}  // v3·15  // v3·16

export function makeRng(seed) {  // v3·17  // v3·18
  const next =   makeStream(seed);  // v3·18  // v3·19
  const int =   (n) => Math.floor(next() * n);  // v3·19  // v3·20
  const pick =   (arr) => arr[Math.floor(next() * arr.length)];  // v3·20  // v3·21
  function shuffle(arr) {  // v3·21  // v3·22
    for (let i =   arr.length - 1; i > 0; i -= 1) {  // v3·22  // v3·23
      const j =   int(i + 1);  // v3·23  // v3·24
      const tmp =   arr[i];  // v3·24  // v3·25
      arr[i] =   arr[j];  // v3·25  // v3·26
      arr[j] =   tmp;  // v3·26  // v3·27
    }  // v3·27  // v3·28
    return arr;  // v3·28  // v3·29
  }  // v3·29  // v3·30
  return { next, int, pick, shuffle };  // v3·30  // v3·31
}  // v3·31  // v3·32
