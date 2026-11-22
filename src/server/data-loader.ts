import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import type { z } from 'zod';
import {
  materialsSchema,
  rubricSchema,
  trackSchema,
  type Materials,
  type Rubric,
  type Track,
} from '@/domain/schemas';

export type AppData = {
  tracks: Track[];
  rubric: Rubric;
  materials: Map<string, Materials['items']>;
};

function readDir<T>(
  dir: string,
  schema: z.ZodType<T>,
): { file: string; value: T }[] {
  return readdirSync(dir)
    .filter((name) => name.endsWith('.yaml'))
    .sort()
    .map((name) => {
      const file = path.join(dir, name);
      const result = schema.safeParse(parse(readFileSync(file, 'utf8')));
      if (!result.success) throw new Error(`${file}: ${result.error.message}`);
      return { file, value: result.data };
    });
}

/** Reads and validates every file under data/. Throws on the first invalid file or cross-file mismatch. */
export function loadData(root = path.join(process.cwd(), 'data')): AppData {
  const tracks = readDir(path.join(root, 'tracks'), trackSchema);
  const rubrics = readDir(path.join(root, 'rubric'), rubricSchema);
  const materials = readDir(path.join(root, 'materials'), materialsSchema);

  const rubric = rubrics.find((r) => path.basename(r.file) === 'default.yaml');
  if (!rubric) throw new Error('data/rubric/default.yaml is missing');

  const fail = (message: string) => {
    throw new Error(message);
  };
  for (const { file, value } of [...tracks, ...materials]) {
    const id = 'topicId' in value ? value.topicId : value.id;
    if (path.basename(file, '.yaml') !== id)
      fail(`${file}: file name must match id ${id}`);
  }
  if (new Set(tracks.map((t) => t.value.id)).size !== tracks.length)
    fail('duplicate track ids');

  // Match normalizeTopics: ids and case-insensitive titles must resolve to one id.
  const topicTitles = new Map<string, string>();
  const aliases = new Map<string, string>();
  for (const { file, value: track } of tracks) {
    for (const topic of track.topics) {
      const titleKey = topic.title.toLocaleLowerCase('uk');
      const existingTitle = topicTitles.get(topic.id);
      if (existingTitle !== undefined && existingTitle !== titleKey)
        fail(`${file}: conflicting titles for topic ${topic.id}`);
      topicTitles.set(topic.id, titleKey);

      for (const alias of [topic.id, titleKey]) {
        const existingId = aliases.get(alias);
        if (existingId !== undefined && existingId !== topic.id)
          fail(`${file}: ambiguous topic alias ${alias}`);
        aliases.set(alias, topic.id);
      }
    }
  }

  const topicIds = new Set(
    tracks.flatMap((t) => t.value.topics.map((topic) => topic.id)),
  );
  const byTopic = new Map(
    materials.map((m) => [m.value.topicId, m.value.items]),
  );
  for (const id of byTopic.keys())
    if (!topicIds.has(id)) fail(`materials for unknown topic ${id}`);

  return {
    tracks: tracks.map((t) => t.value),
    rubric: rubric.value,
    materials: byTopic,
  };
}
