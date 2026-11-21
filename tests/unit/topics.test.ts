import { describe, expect, it } from 'vitest';
import { loadData } from '@/server/data-loader';
import { normalizeTopics, resolveTopic } from '@/server/topics';

const data = loadData();

describe('topic mapping', () => {
  it('maps catalog ids and titles to ids, keeps unknown topics as custom, removes duplicates', () => {
    expect(
      normalizeTopics(data, [
        'HTTP-REST',
        'основи python',
        ' Kubernetes ',
        'http-rest',
        'kubernetes',
      ]),
    ).toEqual(['http-rest', 'python-core', 'Kubernetes']);
  });

  it('resolves a catalog id to its title and study hint, a custom topic to itself', () => {
    expect(resolveTopic(data, 'react')).toMatchObject({
      id: 'react',
      title: 'React',
    });
    expect(resolveTopic(data, 'Kubernetes')).toEqual({
      id: null,
      title: 'Kubernetes',
      studyHint: null,
    });
  });
});
