import type { RoleType, SlotKind, Turn } from '@/domain/schemas';
import type {
  AnalyzeOut,
  LlmCall,
  LlmProvider,
  QuestionOut,
  ReviewOut,
} from './provider';

// Offline demo provider (FR-009): deterministic fixtures, no network, no API key.
// shortcut: fixtures live in code, not data/mock/; move them there if non-developers need to edit them.

const SHORT_ANSWER = 80;

const TOPICS: Record<RoleType, string[]> = {
  technical: [
    'Основи мови програмування',
    'HTTP і REST API',
    'Бази даних і SQL',
    'Git і робота в команді',
  ],
  'non-technical': [
    'Ключові процеси ролі',
    'Робота з клієнтами і запереченнями',
    'Планування і результати',
    'Інструменти ролі і CRM',
  ],
  // Technical topic last, as the analyze prompt asks for hybrid roles.
  hybrid: [
    'Ключові процеси ролі',
    'Робота з клієнтами і запереченнями',
    'Презентація рішення клієнту',
    'Інтеграції і API',
  ],
};

// shortcut: keyword match stands in for the model's role classification offline; ambiguous text is non-technical.
// Whole words only: "engineering team" or "business development" in a sales vacancy must not count.
const HYBRID =
  /pre-?sales|sales engineer|solutions? (engineer|architect)|technical (product |project )?manager|технічн\S* (pm|менеджер)/i;
const TECHNICAL =
  /\bdevelopers?\b|розробни|програміст|\bengineers?\b|інженер|devops|\bqa\b|тестувальни|backend|frontend|data scientist/i;

export function roleTypeOf(text: string): RoleType {
  if (HYBRID.test(text)) return 'hybrid';
  return TECHNICAL.test(text) ? 'technical' : 'non-technical';
}

const QUESTIONS: Record<SlotKind, string[]> = {
  theory: [
    'Розкажіть, що ви знаєте про тему «{topic}». Які ключові поняття тут найважливіші?',
    'Поясніть на прикладі, як ви застосовували знання з теми «{topic}».',
    'Які типові помилки трапляються в темі «{topic}» і як їх уникнути?',
    'Чим відрізняються основні підходи в темі «{topic}»? Коли який обрати?',
  ],
  practical: [
    'Практичне завдання з теми «{topic}»: опишіть кроки розв’язання і напишіть короткий код або псевдокод.',
  ],
  behavioral: [
    'Розкажіть про ситуацію, коли ви не встигали з дедлайном. Що ви зробили і чого навчилися?',
  ],
};

const ROLE_CASE =
  'Ситуаційне завдання з теми «{topic}»: клієнт сумнівається і відкладає рішення. Опишіть, що ви зробите крок за кроком і чому.';

const FOLLOW_UP =
  'Можете розкрити відповідь детальніше і навести конкретний приклад?';

function scoreFor(turn: Turn): 1 | 2 | 3 | 4 {
  if (turn.skipped || !turn.answer) return 1;
  const length = turn.answer.length + (turn.followUpAnswer?.length ?? 0);
  return length < SHORT_ANSWER ? 2 : length < 300 ? 3 : 4;
}

function review(turn: Turn, criterionIds: string[]): ReviewOut {
  const score = scoreFor(turn);
  return {
    scores: criterionIds.map((criterionId) => ({
      criterionId,
      score,
      reason:
        score >= 3
          ? 'Відповідь загалом відповідає питанню.'
          : 'Відповідь закоротка або неповна.',
    })),
    strengths: score >= 3 ? ['Відповідь по суті питання'] : [],
    mistakes: score >= 4 ? [] : ['Бракує конкретних прикладів'],
    strongAnswer:
      'Сильна відповідь пояснює ключові поняття, наводить приклад з досвіду і згадує обмеження підходу.',
  };
}

export class MockProvider implements LlmProvider {
  async generate(call: LlmCall): Promise<unknown> {
    switch (call.kind) {
      case 'analyze': {
        const roleType = roleTypeOf(call.text);
        const out: AnalyzeOut = {
          roleType,
          level: 'junior',
          topics: [...TOPICS[roleType]],
        };
        return out;
      }
      case 'question': {
        const { slot, topicTitle } = call;
        const variants =
          slot.kind === 'practical' && call.analysis.roleType !== 'technical'
            ? [ROLE_CASE]
            : QUESTIONS[slot.kind];
        const out: QuestionOut = {
          question: variants[slot.index % variants.length].replace(
            '{topic}',
            topicTitle,
          ),
        };
        return out;
      }
      case 'follow_up': {
        const out: QuestionOut = {
          question: FOLLOW_UP,
          answerIncomplete: (call.turn.answer?.length ?? 0) < SHORT_ANSWER,
        };
        return out;
      }
      case 'review':
        return review(call.turn, call.criterionIds);
    }
  }
}
