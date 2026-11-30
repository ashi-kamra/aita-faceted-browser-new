import { useState, useMemo } from "react";
import { POSTS, LABELS, LABELERS, BOUNDS, STEPS, toValue, toPos, applyFilters } from "./filters.js";
import { useVotes, VOTE_OPTIONS } from "./useVotes.js";

function CheckboxFacet({ title, options, selected, counts, onToggle }) {
  return (
    <fieldset>
      <legend>{title}</legend>
      {options.map(label => {
        const on = selected.includes(label);
        const count = counts?.[label];           // undefined when counts isn't passed
        const disabled = !on && count === 0;     // only disable when we know the count is 0
        return (
          <label key={label} className={"check" + (disabled ? " off" : "")}>
            <input type="checkbox" checked={on} disabled={disabled} onChange={() => onToggle(label)} />
            {label}
            {count !== undefined && <span className="count">{count}</span>}
          </label>
        );
      })}
    </fieldset>
  );
}

function RangeFacet({ label, bounds, value, onChange }) {
  const [lo, hi] = value;
  return (
    <fieldset>
      <legend>{label}</legend>
      <div className="readout">{lo.toLocaleString()} to {hi.toLocaleString()}</div>
      <div className="range">
        <span>Min</span>
        <input type="range" min="0" max={STEPS} value={toPos(lo, bounds)} aria-label={label + " minimum"}
          onChange={e => onChange([Math.min(toValue(+e.target.value, bounds), hi), hi])} />
        <span>Max</span>
        <input type="range" min="0" max={STEPS} value={toPos(hi, bounds)} aria-label={label + " maximum"}
          onChange={e => onChange([lo, Math.max(toValue(+e.target.value, bounds), lo)])} />
      </div>
    </fieldset>
  );
}

function VoteBar({ postId, getCount, onVote }) {
  return (
    <div className="votes" role="group" aria-label="Vote on this post">
      {VOTE_OPTIONS.map(opt => (
        <button key={opt} className="vote" onClick={() => onVote(postId, opt)}>
          {opt} <span className="vote-count">{getCount(postId, opt)}</span>
        </button>
      ))}
    </div>
  );
}

function PostCard({ p, getCount, onVote }) {
  const short = p.post.length > 260 ? p.post.slice(0, 260).trimEnd() + "…" : p.post;
  return (
    <article className="card">
      <h2>{p.title}</h2>
      <div className="meta">
        <span>{p.upvotes.toLocaleString()} upvotes</span>
        <span>{p.comments.toLocaleString()} comments</span>
        <span>{p.words.toLocaleString()} words</span>
        <a href={p.link} target="_blank" rel="noopener noreferrer">View on Reddit</a>
      </div>
      <div className="tags">
        {p.conflicts.map(c => <span className="tag" key={c}>{c}</span>)}
        <span className={"tag tag-labeler " + (p.labeler === "Ashi Labeled" ? "tag-ashi" : "tag-ai")}>
          {p.labeler}
        </span>
      </div>
      {p.post.length > 260
        ? <details><summary>{short}</summary><p>{p.post}</p></details>
        : <p>{short}</p>}
      <VoteBar postId={p.id} getCount={getCount} onVote={onVote} />
    </article>
  );
}

export default function App() {
  const [conflicts, setConflicts] = useState([]);
  const [upvotes, setUpvotes] = useState(BOUNDS.upvotes);
  const [comments, setComments] = useState(BOUNDS.comments);
  const [words, setWords] = useState(BOUNDS.words);
  const [labelers, setLabelers] = useState([]);
  const [sort, setSort] = useState("default");
  const { getCount, addVote } = useVotes();

  const results = useMemo(
    () => applyFilters(POSTS, { conflicts, upvotes, comments, words, labelers, query: null }),
    [conflicts, upvotes, comments, words, labelers]);

  // Facet counts: how many current results carry each label
  const counts = useMemo(
    () => Object.fromEntries(LABELS.map(l => [l, results.filter(p => p.conflicts.includes(l)).length])),
    [results]);

  const labelerCounts = useMemo(() => {
    const others = applyFilters(POSTS, { conflicts, upvotes, comments, words, labelers: [], query: null });
    return Object.fromEntries(LABELERS.map(l => [l, others.filter(p => p.labeler === l).length]));
  }, [conflicts, upvotes, comments, words]);

  const shown = useMemo(() => {
    if (sort === "default") return results;
    return [...results].sort((a, b) => b[sort] - a[sort]);
  }, [results, sort]);

  const toggleIn = setter => l => setter(c => c.includes(l) ? c.filter(x => x !== l) : [...c, l]);
  const reset = () => {
    setConflicts([]); setUpvotes(BOUNDS.upvotes); setComments(BOUNDS.comments); setWords(BOUNDS.words); setLabelers([]);
  };

  return (
    <>
      <header><h1>Are They The Asshole?</h1></header>
      <div className="layout">
        <aside>
          <CheckboxFacet title="Core of conflict" options={LABELS} selected={conflicts} counts={counts}
            onToggle={toggleIn(setConflicts)} />
          <CheckboxFacet title="Labeled by" options={LABELERS} selected={labelers}
            onToggle={toggleIn(setLabelers)} />
          <RangeFacet label="Upvotes" bounds={BOUNDS.upvotes} value={upvotes} onChange={setUpvotes} />
          <RangeFacet label="Comments" bounds={BOUNDS.comments} value={comments} onChange={setComments} />
          <RangeFacet label="Word count" bounds={BOUNDS.words} value={words} onChange={setWords} />
          <button onClick={reset}>Reset filters</button>
        </aside>
        <main>
          <div className="bar">
            <strong>{shown.length} of {POSTS.length} posts</strong>
            <label>Sort by{" "}
              <select value={sort} onChange={e => setSort(e.target.value)}>
                <option value="default">Dataset order</option>
                <option value="upvotes">Most upvotes</option>
                <option value="comments">Most comments</option>
                <option value="words">Longest posts</option>
              </select>
            </label>
          </div>
          {shown.length === 0
            ? <div className="empty"><p>No post has every selected label within these ranges.</p>
                <button className="primary" onClick={reset}>Reset filters</button></div>
            : shown.map(p => <PostCard key={p.id} p={p} getCount={getCount} onVote={addVote} />)}
        </main>
      </div>
    </>
  );
}