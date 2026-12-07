import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'vitest';
import { parse } from 'yaml';
import { z } from 'zod';
import { BEHAVIORAL_TOPIC } from '@/domain/interview-engine';
import { slotKindSchema, type Turn } from '@/domain/schemas';
import { questionScore } from '@/domain/scoring';
import { callModel, getDeps } from '@/server/api/common';
import { parseEnvironment } from '@/server/environment';
import { LlmError } from '@/server/llm/provider';
import { PROMPT_VERSION } from '@/server/prompts';

// E1 (T013, evaluation.md): reviews 20 fixed answers with the real model and compares
// question scores with the team's agreed labels. Run: npm run e1
// Answers and scores are synthetic team data, so writing them to results.json is allowed.

const OFFICIAL_DIR = path.join(process.cwd(), 'specs/001-mockup-prototype/e1');
// E1_DIR points a dry run at a scratch copy; only the official dir requires the real model.
const dir = process.env.E1_DIR ?? OFFICIAL_DIR;
const official = path.resolve(dir) === OFFICIAL_DIR;
// Temperature is fixed in src/server/llm/openai-compatible.ts.
const TEMPERATURE = 0.2;
// Protocol: question score 3-5 means strong, 1-2 weak; scores are decimals, so the cut is 3.0 (as the plan's weak cutoff).
const STRONG_FROM = 3;

const answersSchema = z
  .array(
    z.strictObject({
      id: z.string(),
      track: z.string(),
      kind: slotKindSchema,
      topic: z.string(),
      question: z.string().min(1),
      answer: z.string().min(1),
    }),
  )
  .length(20);
const label = z.enum(['strong', 'weak']);
const labelsSchema = z.record(
  z.string(),
  z.strictObject({
    a: label,
    // Null when only one labeler took part (decision 2026-11-23, recorded in evaluation.md).
    b: label.nullable(),
    agreed: z.enum(['strong', 'weak', 'excluded']),
  }),
);

function readYaml<T>(file: string, schema: z.ZodType<T>): T {
  return schema.parse(parse(readFileSync(path.join(dir, file), 'utf8')));
}

test('E1 scoring quality', { timeout: 0 }, async () => {
  if (existsSync('.env')) process.loadEnvFile('.env');
  const env = parseEnvironment(process.env);
  const resultsFile = path.join(dir, 'results.json');
  if (official) {
    if (env.LLM_PROVIDER !== 'openai-compatible')
      throw new Error('E1 needs LLM_PROVIDER=openai-compatible in .env');
    if (existsSync(resultsFile))
      throw new Error('results.json exists: first results are never rerun');
    if (execSync('git status --porcelain', { encoding: 'utf8' }).trim())
      throw new Error('commit answers.yaml and labels.yaml first');
  }

  const answers = readYaml('answers.yaml', answersSchema);
  const labels = readYaml('labels.yaml', labelsSchema);
  const ids = answers.map((a) => a.id);
  if (
    new Set(ids).size !== ids.length ||
    Object.keys(labels).length !== ids.length ||
    ids.some((id) => !labels[id])
  )
    throw new Error('labels.yaml must label every answer id exactly once');

  // Offline batch, not a user request: wait out free-tier daily-limit 429s for up to 20 min per review.
  const deps = { ...getDeps(), reviewBudgetMs: 1_200_000 };
  const { rubric, tracks } = deps.data;
  const criterionIds = rubric.criteria.map((c) => c.id);

  const rows = [];
  for (const [index, a] of answers.entries()) {
    const track = tracks.find((t) => t.id === a.track);
    const topics = track?.topics.map((t) => t.id) ?? [];
    if (!track || (a.topic !== BEHAVIORAL_TOPIC && !topics.includes(a.topic)))
      throw new Error(`${a.id}: unknown track or topic`);
    const turn: Turn = {
      slot: { index: index % 6, kind: a.kind, topic: a.topic },
      question: a.question,
      answer: a.answer,
      skipped: false,
    };
    const agreed = labels[a.id].agreed;
    try {
      const out = await callModel(
        deps,
        {
          kind: 'review',
          analysis: {
            trackId: track.id,
            level: track.level,
            topics,
            language: 'uk',
            roleType: track.roleType,
          },
          turn,
          criterionIds,
        },
        (o) =>
          o.scores.length === criterionIds.length &&
          criterionIds.every((id) => o.scores.some((s) => s.criterionId === id))
            ? o
            : undefined,
      );
      const score = questionScore(rubric, out.scores);
      const trainer = score >= STRONG_FROM ? 'strong' : 'weak';
      rows.push({
        id: a.id,
        agreed,
        questionScore: score,
        trainer,
        match: agreed !== 'excluded' && trainer === agreed,
        scores: out.scores.map(({ criterionId, score }) => ({
          criterionId,
          score,
        })),
      });
    } catch (error) {
      // Quota, network or timeout says nothing about scoring quality: abort without results.json.
      if (!(error instanceof LlmError) || error.code !== 'llm_invalid')
        throw error;
      // Invalid output twice is a trainer miss, recorded separately (evaluation.md: refusals apart).
      rows.push({ id: a.id, agreed, error: error.code, match: false });
    }
  }

  const counted = rows.filter((r) => r.agreed !== 'excluded');
  const summary = {
    matched: counted.filter((r) => r.match).length,
    denominator: counted.length,
    excluded: rows.length - counted.length,
    errors: rows.filter((r) => 'error' in r).length,
    labelers: ids.every((id) => labels[id].b) ? 2 : 1,
    labelerDisagreements: ids.filter(
      (id) => labels[id].b && labels[id].a !== labels[id].b,
    ).length,
    target: 'at least 80% of denominator (16 of 20)',
  };
  const fixation = {
    date: new Date().toISOString(),
    commit: execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim(),
    promptVersion: PROMPT_VERSION,
    provider: env.LLM_PROVIDER,
    baseUrlHost: env.LLM_BASE_URL ? new URL(env.LLM_BASE_URL).host : null,
    model: env.LLM_MODEL || null,
    temperature: TEMPERATURE,
    maxTokens: env.LLM_MAX_TOKENS,
    rubric: rubric.id,
    strongFrom: STRONG_FROM,
  };
  writeFileSync(
    resultsFile,
    `${JSON.stringify({ fixation, summary, rows }, null, 2)}\n`,
  );
  console.log(JSON.stringify(summary));
});
