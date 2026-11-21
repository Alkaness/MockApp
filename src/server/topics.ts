import type { AppData } from './data-loader';

export type ResolvedTopic = {
  id: string | null;
  title: string;
  studyHint: string | null;
};

// Topic decision (2026-11-21): state stores catalog ids from data/tracks when known,
// otherwise the model's free-text title as a custom topic (no materials, AC-402 message).

function catalog(data: AppData) {
  const byId = new Map<string, { title: string; studyHint: string }>();
  for (const track of data.tracks)
    for (const t of track.topics) byId.set(t.id, t);
  return byId;
}

const key = (s: string) => s.trim().toLocaleLowerCase('uk');

/** Maps model topics to catalog ids (by id or exact title, case-insensitive); keeps unknown ones as custom; drops duplicates. */
export function normalizeTopics(data: AppData, topics: string[]): string[] {
  const byId = catalog(data);
  const byTitle = new Map([...byId].map(([id, t]) => [key(t.title), id]));
  const result = topics.map((topic) => {
    const trimmed = topic.trim();
    if (byId.has(key(trimmed))) return key(trimmed);
    return byTitle.get(key(trimmed)) ?? trimmed;
  });
  return result.filter(
    (t, i) => result.findIndex((u) => key(u) === key(t)) === i,
  );
}

export function resolveTopic(data: AppData, topic: string): ResolvedTopic {
  const known = catalog(data).get(topic);
  return known
    ? { id: topic, title: known.title, studyHint: known.studyHint }
    : { id: null, title: topic, studyHint: null };
}
