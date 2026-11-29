// All data loading and filtering logic lives here, separate from the UI.
import raw from "./data/posts.json";

/* ---------- Data ---------- */
// Each post: { title, post, link, upvotes, comments, conflicts: [label, ...], topComments: [...] }
export const wordCount = text => (text.match(/\S+/g) || []).length;   // split on whitespace and count
// IDs 1-200 were labeled by Ashi; the rest were labeled by AI.
export const ASHI_LABELED_MAX_ID = 200;
export const POSTS = raw.map(p => ({
  ...p,
  words: wordCount(p.post),                                              // adds p.words to every post
  labeler: p.id <= ASHI_LABELED_MAX_ID ? "Ashi Labeled" : "AI Labeled",  // IDs 1-200 vs the rest
}));

/* ---------- Facet metadata, derived from the data ---------- */
export const LABELS = [...new Set(POSTS.flatMap(p => p.conflicts))].sort();
const rangeOf = key => { const v = POSTS.map(p => p[key]); return [Math.min(...v), Math.max(...v)]; };
export const BOUNDS = {
  upvotes: rangeOf("upvotes"),
  comments: rangeOf("comments"),
  words: rangeOf("words"),
};

/* ---------- Log-scale slider helpers ---------- */
// The slider moves through 0..STEPS; positions map to real values on a log1p curve.
export const STEPS = 1000;
export const toValue = (pos, [min, max]) =>
  Math.min(max, Math.max(min, Math.round(Math.expm1((pos / STEPS) * Math.log1p(max)))));
export const toPos = (val, [, max]) => Math.round((Math.log1p(val) / Math.log1p(max)) * STEPS);

/* ---------- Filtering ---------- */
const matchesConflicts = (p, selected) => selected.every(l => p.conflicts.includes(l)); // ALL logic
const inRange = (v, [lo, hi]) => v >= lo && v <= hi;

export const LABELERS = ["Ashi Labeled", "AI Labeled"];
// ANY logic: each post has exactly one labeler, so ticking both boxes shows both groups
const matchesLabelers = (p, selected) => selected.length === 0 || selected.includes(p.labeler);

// Placeholder for later: return the posts BM25 ranks for the query.
export const bm25Search = (posts, query) => posts;

export function applyFilters(posts, f) {
  const candidates = f.query ? bm25Search(posts, f.query) : posts;
  return candidates.filter(p =>
    matchesConflicts(p, f.conflicts) &&
    inRange(p.upvotes, f.upvotes) &&
    inRange(p.comments, f.comments) &&
    inRange(p.words, f.words) &&
    matchesLabelers(p, f.labelers));
}