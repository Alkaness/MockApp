import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { parse, stringify } from 'yaml';
import type { Materials, Rubric, Track } from '@/domain/schemas';
import { loadData } from '@/server/data-loader';

const realData = path.join(process.cwd(), 'data');

describe('data/ files (FR-007)', () => {
  const data = loadData();

  it('has the three template tracks from AC-103', () => {
    expect(data.tracks.map((t) => t.id).sort()).toEqual([
      'frontend',
      'python-backend',
      'qa',
    ]);
  });

  it('has a 3-criterion rubric whose weights sum to 1', () => {
    expect(data.rubric.criteria).toHaveLength(3);
    expect(
      data.rubric.criteria.reduce((sum, c) => sum + c.weight, 0),
    ).toBeCloseTo(1, 9);
  });

  it('has 3-5 curated https materials for every template topic (AC-402)', () => {
    for (const track of data.tracks) {
      for (const topic of track.topics) {
        const items = data.materials.get(topic.id);
        expect(items, `${track.id}/${topic.id}`).toBeDefined();
        expect(items!.length).toBeGreaterThanOrEqual(3);
        expect(items!.length).toBeLessThanOrEqual(5);
      }
    }
  });
});

describe('loadData rejects invalid data', () => {
  let dir: string;
  const copy = () => {
    dir = mkdtempSync(path.join(tmpdir(), 'mockup-data-'));
    cpSync(realData, dir, { recursive: true });
    return dir;
  };
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  const editYaml = <T>(root: string, file: string, edit: (data: T) => void) => {
    const target = path.join(root, file);
    const data = parse(readFileSync(target, 'utf8')) as T;
    edit(data);
    writeFileSync(target, stringify(data));
  };

  const rubricWithWeights = (a: number, b: number, c: number) =>
    ['correctness', 'completeness', 'clarity']
      .map(
        (id, i) =>
          `  - id: ${id}\n    title: T\n    weight: ${[a, b, c][i]}\n    descriptors: { 1: a, 3: b, 5: c }\n`,
      )
      .join('');

  it.each([
    [
      'weights not summing to 1',
      'rubric/default.yaml',
      `id: default-v1\nscale: { min: 1, max: 5 }\ncriteria:\n${rubricWithWeights(0.5, 0.3, 0.1)}`,
      /weights must sum to 1/,
    ],
    [
      'non-https material link',
      'materials/git.yaml',
      'topicId: git\nitems:\n' +
        '  - { title: A, url: "http://example.com", language: en }\n'.repeat(3),
      /materials\/git\.yaml/,
    ],
    [
      'materials for an unknown topic',
      'materials/rust.yaml',
      'topicId: rust\nitems:\n' +
        [1, 2, 3]
          .map(
            (n) =>
              `  - { title: A, url: "https://example.com/${n}", language: en }\n`,
          )
          .join(''),
      /unknown topic rust/,
    ],
    [
      'file name not matching id',
      'tracks/qa-copy.yaml',
      'id: qa-other\ntitle: QA\nlevel: junior\nsampleVacancy: "' +
        'а'.repeat(300) +
        '"\ntopics:\n  - { id: a, title: A, studyHint: h }\n  - { id: b, title: B, studyHint: h }\n  - { id: c, title: C, studyHint: h }\n',
      /file name must match id/,
    ],
  ])('%s', (_, file, content, error) => {
    const root = copy();
    writeFileSync(path.join(root, file), content);
    expect(() => loadData(root)).toThrow(error);
  });

  it('rejects repeated topic ids within a template', () => {
    const root = copy();
    editYaml<Track>(root, 'tracks/qa.yaml', (track) => {
      track.topics.push({ ...track.topics[0] });
    });
    expect(() => loadData(root)).toThrow(/topic ids must be unique/);
  });

  it('rejects a topic id that cannot fit the interview state', () => {
    const root = copy();
    editYaml<Track>(root, 'tracks/qa.yaml', (track) => {
      track.topics.push({ ...track.topics[0], id: 'a'.repeat(61) });
    });
    expect(() => loadData(root)).toThrow(/tracks\/qa\.yaml/);
  });

  it('rejects conflicting titles for a shared topic id', () => {
    const root = copy();
    editYaml<Track>(root, 'tracks/qa.yaml', (track) => {
      track.topics.find((topic) => topic.id === 'http-rest')!.title =
        'Інша назва';
    });
    expect(() => loadData(root)).toThrow(
      /conflicting titles for topic http-rest/,
    );
  });

  it.each([' ОСНОВИ PYTHON ', 'PYTHON-CORE'])(
    'rejects an ambiguous title alias: %s',
    (title) => {
      const root = copy();
      editYaml<Track>(root, 'tracks/qa.yaml', (track) => {
        track.topics[0].title = title;
      });
      expect(() => loadData(root)).toThrow(/ambiguous topic alias/);
    },
  );

  it('rejects repeated material URLs instead of counting them as separate resources', () => {
    const root = copy();
    editYaml<Materials>(root, 'materials/git.yaml', (materials) => {
      materials.items[1].url = materials.items[0].url;
    });
    expect(() => loadData(root)).toThrow(/material urls must be unique/);
  });

  it('rejects rubric descriptors containing only whitespace', () => {
    const root = copy();
    editYaml<Rubric>(root, 'rubric/default.yaml', (rubric) => {
      rubric.criteria[0].descriptors[3] = '   ';
    });
    expect(() => loadData(root)).toThrow(/rubric\/default\.yaml/);
  });

  it('accepts weights that sum to 1 despite float rounding', () => {
    const root = copy();
    writeFileSync(
      path.join(root, 'rubric/default.yaml'),
      `id: default-v1\nscale: { min: 1, max: 5 }\ncriteria:\n${rubricWithWeights(0.1, 0.2, 0.7)}`,
    );
    expect(loadData(root).rubric.criteria).toHaveLength(3);
  });
});
