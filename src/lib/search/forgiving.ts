/**
 * Forgiving search: ignores case, accents, punctuation and extra spaces,
 * accepts small typos ("badmintn", "velacheri"), word prefixes ("swim"),
 * and common synonyms ("football" finds turfs, "pool" finds swimming).
 */

const SYNONYMS: Record<string, string[]> = {
  football: ["turf", "futsal", "soccer"],
  soccer: ["turf", "football", "futsal"],
  futsal: ["turf", "football"],
  cricket: ["turf", "nets", "box"],
  shuttle: ["badminton"],
  badminton: ["shuttle"],
  pool: ["swimming", "aquatics"],
  swim: ["swimming", "aquatics"],
  swimming: ["aquatics", "pool"],
  gym: ["fitness", "strength"],
  fitness: ["gym", "strength"],
  workout: ["gym", "fitness"],
  gaming: ["esports", "ps5", "lounge"],
  esports: ["gaming", "ps5"],
  ps5: ["gaming", "esports"],
  game: ["gaming", "esports"],
  bowl: ["bowling"],
  tennis: ["court"],
};

export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** How well one query word matches one text word: 0 (no) to 3 (exact). */
function wordScore(q: string, w: string): number {
  if (q === w) return 3;
  if (w.startsWith(q) && q.length >= 2) return 2.5;
  if (q.length >= 4 && w.includes(q)) return 2;
  const plural = q.endsWith("s") ? q.slice(0, -1) : `${q}s`;
  if (plural === w) return 2.8;
  const max = q.length >= 7 ? 2 : q.length >= 4 ? 1 : 0;
  if (max > 0 && editDistance(q, w.slice(0, q.length + max), max) <= max) return 1.5;
  return 0;
}

/**
 * Score text against a query. Returns 0 when it doesn't match.
 * Every query word must match some word (directly or via a synonym).
 */
export function forgivingScore(query: string, ...fields: Array<string | null | undefined>): number {
  const qWords = normalize(query).split(" ").filter(Boolean);
  if (qWords.length === 0) return 1;
  const words = normalize(fields.filter(Boolean).join(" ")).split(" ").filter(Boolean);
  if (words.length === 0) return 0;

  let total = 0;
  for (const q of qWords) {
    let best = 0;
    for (const w of words) best = Math.max(best, wordScore(q, w));
    if (best < 2) {
      for (const syn of SYNONYMS[q] ?? []) {
        for (const w of words) best = Math.max(best, wordScore(syn, w) * 0.8);
      }
    }
    if (best === 0) return 0;
    total += best;
  }
  return total / qWords.length;
}

export function forgivingFilter<T>(
  items: T[],
  query: string,
  fields: (item: T) => Array<string | null | undefined>
): T[] {
  if (!normalize(query)) return items;
  return items
    .map((item) => ({ item, score: forgivingScore(query, ...fields(item)) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.item);
}

/**
 * For "Showing results for…": swaps each misspelt query word for the closest
 * known word (sports, areas, arena names). Returns null when nothing changed.
 */
export function suggestCorrection(query: string, vocabulary: string[]): string | null {
  const qWords = normalize(query).split(" ").filter(Boolean);
  if (qWords.length === 0) return null;
  const vocab = [...new Set(vocabulary.flatMap((v) => normalize(v).split(" ")).filter((w) => w.length > 2))];
  let changed = false;
  const fixed = qWords.map((q) => {
    // Already a real word, a prefix of one, or a known synonym: keep it.
    if (SYNONYMS[q] || vocab.some((w) => w === q || (w.startsWith(q) && q.length >= 2))) return q;
    let best = q;
    let bestScore = 0;
    for (const w of vocab) {
      const score = wordScore(q, w);
      if (score > bestScore) {
        bestScore = score;
        best = w;
      }
    }
    if (bestScore > 0 && best !== q) changed = true;
    return bestScore > 0 ? best : q;
  });
  return changed ? fixed.join(" ") : null;
}
