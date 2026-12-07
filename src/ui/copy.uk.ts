import type { RoleType, SlotKind } from '@/domain/schemas';

/** Ukrainian decimal comma, one digit: 3.2 -> «3,2». */
const score1 = (n: number) => n.toFixed(1).replace('.', ',');

const SLOT_KINDS = {
  theory: 'Теоретичне питання',
  practical: 'Практичне завдання',
  behavioral: 'Поведінкове питання',
};
// Non-technical and hybrid roles get role questions and situational cases (prompts v3).
const ROLE_SLOT_KINDS = {
  theory: 'Питання по ролі',
  practical: 'Ситуаційне завдання',
  behavioral: 'Поведінкове питання',
};
const ROLE_TYPES: Record<RoleType, string> = {
  technical: 'технічна',
  'non-technical': 'нетехнічна',
  hybrid: 'гібридна',
};

export const copy = {
  score: score1,
  brand: 'MockUp',
  title: 'MockUp - практика співбесід під обрану вакансію',
  description:
    'Практика співбесід під обрану вакансію - українською, у власному темпі.',
  privacy:
    'Не додавайте персональні дані до тексту вакансії чи відповідей на питання.',
  // Draft texts for T003, waiting for UI/UX approval before T007.
  steps: ['Вакансія', 'Співбесіда', 'Розбір', 'План'],
  stepOf: (step: number, total: number, name: string) =>
    `Крок ${step} з ${total} · ${name}`,
  common: {
    retry: 'Спробувати ще раз',
    loading: 'Зачекайте…',
    counter: (used: number, max: number) => `${used} / ${max}`,
  },
  levels: { intern: 'Стажер', junior: 'Junior', middle: 'Middle' },
  slotKind: (kind: SlotKind, roleType: RoleType) =>
    (roleType === 'technical' ? SLOT_KINDS : ROLE_SLOT_KINDS)[kind],
  behavioralTopic: 'Поведінкова співбесіда',
  vacancy: {
    heading: 'Під яку вакансію готуємося?',
    textLabel: 'Текст вакансії',
    textPlaceholder:
      'Вставте опис вакансії: обов’язки, вимоги, технології (від 200 до 8000 символів).',
    templatesHeading: 'Або оберіть шаблон',
    languageLabel: 'Мова співбесіди',
    languages: { uk: 'Українська', en: 'English' },
    languageSoon: 'Англійська з’явиться пізніше',
    templateMeta: (level: string, topics: number) =>
      `${level} · ${topics} ${topics % 10 >= 2 && topics % 10 <= 4 && (topics % 100 < 12 || topics % 100 > 14) ? 'теми' : 'тем'}`,
    start: 'Почати співбесіду',
    analyzing: 'Аналізуємо вакансію…',
    analyzingHint: 'Зазвичай це займає кілька секунд.',
    errorOfferTemplate: 'Ви також можете обрати готовий шаблон вакансії.',
    confirmHeading: 'Перевірте, до чого готуємося',
    confirmDescription:
      'Ми визначили напрям, рівень і теми з тексту вакансії. Співбесіда матиме 6 питань: 4 теоретичні, 1 практичне і 1 поведінкове.',
    trackLabel: 'Напрям',
    customTrack: 'Власна вакансія',
    levelLabel: 'Рівень',
    roleType: (roleType: RoleType) => `Тип ролі: ${ROLE_TYPES[roleType]}`,
    topicsLabel: 'Теми співбесіди',
    confirm: 'Почати',
    change: 'Змінити',
  },
  interview: {
    progress: (current: number, total: number) =>
      `Питання ${current} з ${total}`,
    followUpBadge: 'Уточнення',
    answerLabel: 'Ваша відповідь',
    answerPlaceholder: 'Поясніть своїми словами. Можна навести приклад.',
    submitHint: 'Ctrl + Enter - надіслати відповідь',
    waitingHint:
      'Відповідь надіслано. Поле знову стане доступним з наступним питанням.',
    answerKept: 'Вашу відповідь збережено - її не потрібно вводити знову.',
    submit: 'Надіслати відповідь',
    skip: 'Не знаю',
    waiting: 'Готуємо наступне питання…',
    finishedHeading: 'Співбесіду завершено',
    finishedText:
      'Ви відповіли на всі 6 питань. Розбір з оцінками буде на наступному кроці.',
    toReview: 'Перейти до розбору',
  },
  review: {
    heading: 'Розбір відповідей',
    evaluating: 'Аналізуємо відповіді…',
    evaluatingHint:
      'Оцінюємо 6 відповідей за 3 критеріями. Це може тривати до 3 хвилин.',
    answersKept:
      'Ваші відповіді збережено. Повторна спроба не починає співбесіду заново.',
    overallHint: 'Середнє за 6 питаннями. Пропущене питання рахується як 1.',
    showDetails: 'Показати відповідь і пояснення',
    showStrongAnswer: 'Показати приклад сильної відповіді',
    overall: (score: number) => `${score1(score)} з 5`,
    criterionScore: (score: number) => `${score} / 5`,
    hideDetails: 'Сховати відповідь і пояснення',
    hideStrongAnswer: 'Сховати приклад сильної відповіді',
    overallLabel: 'Загальна оцінка',
    disclaimer: 'Оцінка тренажера, а не прогноз результату реальної співбесіди',
    question: 'Питання',
    answer: 'Ваша відповідь',
    followUp: 'Уточнення',
    noAnswer: 'Відповіді немає',
    criteria: 'Оцінка за критеріями',
    strengths: 'Що вийшло добре',
    mistakes: 'Помилки',
    strongAnswer: 'Приклад сильної відповіді',
    skippedBadge: 'Пропущено',
    toPlan: 'План підготовки',
    skippedReason: 'Питання пропущено.',
  },
  plan: {
    heading: 'План підготовки',
    description:
      'Теми від найслабшої. Матеріали відібрані командою і перевірені вручну.',
    customTopic: 'Власна тема',
    backToReview: 'Переглянути розбір',
    rank: (rank: number) => `${rank}.`,
    whyLabel: 'Чому ця тема в плані',
    studyLabel: 'Що вивчити',
    materialsLabel: 'Матеріали',
    again: 'Пройти ще одну співбесіду з цих тем',
    why: (score: number, criterion: string, descriptor: string) =>
      `Середній бал з теми: ${score1(score)} з 5. Найслабше місце - ${criterion.toLocaleLowerCase('uk')}: ${descriptor.toLocaleLowerCase('uk')}.`,
    customStudyHint: (criterion: string, target: string) =>
      `Попрацюйте над критерієм «${criterion}». Мета: ${target.toLocaleLowerCase('uk')}.`,
    noMaterials: 'Матеріали для цієї теми ще не додано',
    loading: 'Складаємо план…',
  },
  errors: {
    network:
      'Не вдалося з’єднатися із сервером. Перевірте з’єднання і спробуйте ще раз.',
    validation:
      'Запит має неправильний формат. Оновіть сторінку і спробуйте ще раз.',
    answerTooLong: 'Відповідь задовга. Скоротіть її до 4000 символів.',
    vacancyLength:
      'Додайте текст вакансії довжиною від 200 до 8000 символів або оберіть шаблон.',
    llm_timeout: 'AI не відповів вчасно. Спробуйте ще раз.',
    llm_invalid:
      'AI повернув некоректну відповідь. Спробуйте ще раз - оцінки не вигадуються.',
    llm_unavailable:
      'AI зараз недоступний. Спробуйте пізніше або скористайтеся демо-режимом.',
  },
} as const;
