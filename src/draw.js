/**
 * Seed metnini deterministik 128-bit başlangıç durumuna dönüştürür (cyrb128).
 */
function hashSeed128(seedText) {
  let h1 = 1779033703;
  let h2 = 3144134277;
  let h3 = 1013904242;
  let h4 = 2773480762;

  for (let i = 0; i < seedText.length; i += 1) {
    const ch = seedText.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ ch, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ ch, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ ch, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ ch, 2716044179);
  }

  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);

  return [h1 >>> 0, h2 >>> 0, h3 >>> 0, h4 >>> 0];
}

/**
 * Sabit seed ile her tarayıcı ve cihazda aynı diziyi üreten
 * deterministik PRNG (sfc32). [0, 1) aralığında sayı döndürür.
 */
export function createSeededRng(seed) {
  let [a, b, c, d] = hashSeed128(String(seed));

  return function nextRandom() {
    a >>>= 0;
    b >>>= 0;
    c >>>= 0;
    d >>>= 0;
    let t = (a + b) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    d = (d + 1) | 0;
    t = (t + d) | 0;
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
}

function seededRandomInt(rng, max) {
  return Math.floor(rng() * max);
}

function seededShuffle(items, rng) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = seededRandomInt(rng, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const MAX_DRAW_ATTEMPTS = 5000;

/**
 * Sabit seed ve deterministik PRNG kullanarak:
 * a) Kimsenin kendine çıkmadığı (giver !== receiver)
 * b) Çift yönlü exclusions listesindeki hiçbir çiftin eşleşmediği
 * ilk deterministik permütasyonu üretir.
 *
 * @param {string[]} participants
 * @param {string} seed
 * @param {Array<[string, string]>} exclusions
 * @returns {Map<string, string>} giver -> receiver eşleşme haritası
 */
export function createDeterministicAssignments(participants, seed, exclusions = []) {
  const clean = participants.map((name) => String(name).trim()).filter(Boolean);
  const n = clean.length;

  if (n < 2) {
    const msg = 'Çekiliş için en az 2 katılımcı gereklidir.';
    console.error(`[Secret Santa] ${msg}`);
    throw new Error(msg);
  }

  const indexByLowerName = new Map();
  for (let i = 0; i < n; i += 1) {
    const key = clean[i].toLocaleLowerCase('tr-TR');
    if (indexByLowerName.has(key)) {
      const msg = `Katılımcı isimleri birbirinden farklı olmalıdır: "${clean[i]}"`;
      console.error(`[Secret Santa] ${msg}`);
      throw new Error(msg);
    }
    indexByLowerName.set(key, i);
  }

  // Çift yönlü yasaklı eşleşmeleri indeks çifti olarak hazırla
  const forbidden = new Set();
  for (const pair of exclusions) {
    if (!Array.isArray(pair) || pair.length < 2) continue;
    const keyA = String(pair[0]).trim().toLocaleLowerCase('tr-TR');
    const keyB = String(pair[1]).trim().toLocaleLowerCase('tr-TR');
    const idxA = indexByLowerName.get(keyA);
    const idxB = indexByLowerName.get(keyB);

    if (idxA === undefined || idxB === undefined || idxA === idxB) continue;
    forbidden.add(`${idxA}=>${idxB}`);
    forbidden.add(`${idxB}=>${idxA}`);
  }

  const rng = createSeededRng(seed);
  const indices = Array.from({ length: n }, (_, i) => i);

  let perm = null;
  for (let attempt = 0; attempt < MAX_DRAW_ATTEMPTS; attempt += 1) {
    const candidate = seededShuffle(indices, rng);
    let isValid = true;

    for (let giverIdx = 0; giverIdx < n; giverIdx += 1) {
      const receiverIdx = candidate[giverIdx];
      if (giverIdx === receiverIdx || forbidden.has(`${giverIdx}=>${receiverIdx}`)) {
        isValid = false;
        break;
      }
    }

    if (isValid) {
      perm = candidate;
      break;
    }
  }

  if (!perm) {
    const msg =
      `${MAX_DRAW_ATTEMPTS} deneme sonunda geçerli bir eşleşme bulunamadı. ` +
      'Lütfen config içindeki exclusions (yasaklı eşleşmeler) listesini kontrol edin.';
    console.error(`[Secret Santa] ${msg}`);
    throw new Error(msg);
  }

  const map = new Map();
  for (let i = 0; i < n; i += 1) {
    map.set(clean[i], clean[perm[i]]);
  }
  return map;
}
