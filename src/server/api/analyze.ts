import { z } from 'zod';
import {
  langSchema,
  vacancyAnalysisSchema,
  type VacancyAnalysis,
} from '@/domain/schemas';
import { redactContacts } from '@/server/privacy';
import { normalizeTopics } from '@/server/topics';
import { copy } from '@/ui/copy.uk';
import { callModel, ValidationError, type Deps } from './common';

const MIN_VACANCY = 200;
const MAX_VACANCY = 8000;

const bodySchema = z.union([
  z.strictObject({ trackId: z.string().min(1), language: langSchema }),
  z.strictObject({ text: z.string(), language: langSchema }),
]);

/** POST /api/vacancy/analyze: template topics without the model (AC-103), otherwise one model call. */
export async function analyzeVacancy(
  body: unknown,
  deps: Deps,
): Promise<VacancyAnalysis> {
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) throw new ValidationError();
  const input = parsed.data;

  if ('trackId' in input) {
    const track = deps.data.tracks.find((t) => t.id === input.trackId);
    if (!track) throw new ValidationError();
    return {
      trackId: track.id,
      level: track.level,
      topics: track.topics.map((t) => t.id),
      language: input.language,
      roleType: track.roleType,
    };
  }

  const text = input.text.trim();
  if (text.length < MIN_VACANCY || text.length > MAX_VACANCY)
    throw new ValidationError(copy.errors.vacancyLength);

  return callModel(
    deps,
    { kind: 'analyze', text: redactContacts(text), language: input.language },
    // Duplicates collapse in normalizeTopics; fewer than 3 left counts as invalid output.
    (out) =>
      vacancyAnalysisSchema.safeParse({
        trackId: 'custom',
        level: out.level,
        topics: normalizeTopics(deps.data, out.topics),
        language: input.language,
        roleType: out.roleType,
      }).data,
  );
}
