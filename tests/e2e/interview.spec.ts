import type { Locator, Page } from '@playwright/test';
import { expect, LONG_ANSWER, test } from './fixtures';

const VACANCY =
  'Шукаємо Junior Python Backend Developer у продуктову команду. Ви будете розробляти REST API на Python, писати SQL-запити до PostgreSQL, покривати код тестами pytest і працювати з Git у команді з code review. Очікуємо знання основ Python.';

async function answerAll(page: Page) {
  for (let n = 1; n <= 6; n++) {
    await expect(page.getByText(`Питання ${n} з 6`)).toBeVisible();
    await page.getByLabel('Ваша відповідь').fill(LONG_ANSWER);
    await page.getByRole('button', { name: 'Надіслати відповідь' }).click();
  }
}

async function tabTo(page: Page, target: Locator) {
  for (let i = 0; i < 25; i++) {
    if (await target.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  await expect(target).toBeFocused();
}

test('template path: C1-C2 with the mouse, no AI analysis, 6 questions', async ({
  page,
}) => {
  const analyzeBodies: unknown[] = [];
  page.on('request', (r) => {
    if (r.url().endsWith('/api/vacancy/analyze'))
      analyzeBodies.push(r.postDataJSON());
  });
  await page.goto('/');
  await expect(page).toHaveTitle(
    'MockUp - практика співбесід під обрану вакансію',
  );
  await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
  await expect(page.getByText(/Не додавайте персональні дані/)).toBeVisible(); // AC-105

  await page.getByRole('button', { name: /Junior QA Engineer/ }).click();
  await page.getByRole('button', { name: 'Почати співбесіду' }).click();

  await expect(
    page.getByRole('heading', { name: 'Перевірте, до чого готуємося' }),
  ).toBeVisible();
  await expect(page.getByText('Junior QA Engineer')).toBeVisible();
  await expect(page.getByText('Тип ролі: технічна')).toBeVisible();
  expect(analyzeBodies).toEqual([{ trackId: 'qa', language: 'uk' }]); // AC-103

  await page.getByRole('button', { name: 'Почати', exact: true }).click();
  await answerAll(page);
  await expect(
    page.getByRole('heading', { name: 'Співбесіду завершено' }),
  ).toBeVisible();
  await expect(page.getByText(/з 5/)).toHaveCount(0); // AC-204: no scores during the interview
});

test('pasted text: validation, AI analysis, «Змінити» keeps the text', async ({
  page,
}) => {
  let analyzeCalls = 0;
  page.on('request', (r) => {
    if (r.url().endsWith('/api/vacancy/analyze')) analyzeCalls++;
  });
  await page.goto('/');
  const field = page.getByLabel('Текст вакансії');
  await field.fill('Коротка вакансія');
  await page.getByRole('button', { name: 'Почати співбесіду' }).click();
  await expect(
    page.getByText(/від 200 до 8000 символів або оберіть шаблон/),
  ).toBeVisible(); // AC-102
  expect(analyzeCalls).toBe(0);

  await field.fill(VACANCY);
  await page.getByRole('button', { name: 'Почати співбесіду' }).click();
  await expect(page.getByText('Власна вакансія')).toBeVisible(); // AC-101
  await expect(page.getByText('HTTP і REST API')).toBeVisible();
  await page.getByRole('button', { name: 'Змінити' }).click();
  await expect(page.getByLabel('Текст вакансії')).toHaveValue(VACANCY);
});

test('non-technical vacancy: role type on confirm, role labels in the interview', async ({
  page,
}) => {
  await page.goto('/');
  await page
    .getByLabel('Текст вакансії')
    .fill(
      'Sales Manager B2B SaaS. Шукаємо менеджера з продажу B2B SaaS-продукту для складського обліку. Обов’язки: пошук і кваліфікація лідів, демо разом з engineering-командою, робота із запереченнями, ведення угод у CRM, виконання квартального плану продажів. Вимоги: від 1 року в B2B-продажах, переговори.',
    );
  await page.getByRole('button', { name: 'Почати співбесіду' }).click();
  await expect(page.getByText('Тип ролі: нетехнічна')).toBeVisible();
  await page.getByRole('button', { name: 'Почати', exact: true }).click();
  await expect(page.getByText('Питання по ролі')).toBeVisible();
  await expect(page.getByText('Теоретичне питання')).toHaveCount(0);
});

test('analysis error shows retry and template offer, text is kept', async ({
  page,
}) => {
  await page.route('**/api/vacancy/analyze', (route) =>
    route.fulfill({
      status: 503,
      json: {
        error: { code: 'llm_unavailable', message: 'AI зараз недоступний.' },
      },
    }),
  );
  await page.goto('/');
  await page.getByLabel('Текст вакансії').fill(VACANCY);
  await page.getByRole('button', { name: 'Почати співбесіду' }).click();
  const alert = page.getByRole('alert').filter({ hasText: /\S/ });
  await expect(alert).toContainText('AI зараз недоступний.'); // AC-104
  await expect(alert).toContainText('обрати готовий шаблон');
  await expect(page.getByLabel('Текст вакансії')).toHaveValue(VACANCY);

  await page.unroute('**/api/vacancy/analyze');
  await alert.getByRole('button', { name: 'Спробувати ще раз' }).click();
  await expect(page.getByText('Власна вакансія')).toBeVisible();
});

test('follow-up, «Не знаю», long answer and AI error during the interview', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Junior Frontend Developer/ }).click();
  await page.getByRole('button', { name: 'Почати співбесіду' }).click();
  await page.getByRole('button', { name: 'Почати', exact: true }).click();

  const answer = page.getByLabel('Ваша відповідь');
  const submit = page.getByRole('button', { name: 'Надіслати відповідь' });

  // AC-202: a short answer gets one follow-up within the same question.
  await expect(page.getByText('Питання 1 з 6')).toBeVisible();
  await answer.fill('Коротко.');
  await submit.click();
  await expect(page.getByText('Уточнення')).toBeVisible();
  await expect(page.getByText('Питання 1 з 6')).toBeVisible();
  // AC-203: «Не знаю» on the follow-up moves on.
  await page.getByRole('button', { name: 'Не знаю' }).click();
  await expect(page.getByText('Питання 2 з 6')).toBeVisible();
  await expect(page.getByText('Уточнення')).toHaveCount(0);

  // AC-206: over 4000 characters is not sent.
  let turnCalls = 0;
  page.on('request', (r) => {
    if (r.url().endsWith('/api/interview/turn')) turnCalls++;
  });
  await answer.fill('а'.repeat(4001));
  await submit.click();
  await expect(page.getByText(/Скоротіть її до 4000 символів/)).toBeVisible();
  expect(turnCalls).toBe(0);

  // AC-205: an AI error keeps the answer and offers a retry.
  await page.route('**/api/interview/turn', (route) =>
    route.fulfill({
      status: 504,
      json: {
        error: { code: 'llm_timeout', message: 'AI не відповів вчасно.' },
      },
    }),
  );
  await answer.fill(LONG_ANSWER);
  await submit.click();
  await expect(page.getByRole('alert').filter({ hasText: /\S/ })).toContainText(
    'AI не відповів вчасно.',
  );
  await expect(answer).toHaveValue(LONG_ANSWER);
  await page.unroute('**/api/interview/turn');
  await page.getByRole('button', { name: 'Спробувати ще раз' }).click();
  await expect(page.getByText('Питання 3 з 6')).toBeVisible();
  await expect(page.getByRole('alert').filter({ hasText: /\S/ })).toHaveCount(
    0,
  );
});

test('keyboard only: template, confirm and answers with Ctrl+Enter', async ({
  page,
}) => {
  await page.goto('/');
  const template = page.getByRole('button', { name: /Junior Python Backend/ });
  await tabTo(page, template);
  await page.keyboard.press('Enter');
  await expect(template).toHaveAttribute('aria-pressed', 'true');
  await tabTo(page, page.getByRole('button', { name: 'Почати співбесіду' }));
  await page.keyboard.press('Enter');

  await expect(
    page.getByRole('heading', { name: 'Перевірте, до чого готуємося' }),
  ).toBeFocused();
  await tabTo(page, page.getByRole('button', { name: 'Почати', exact: true }));
  await page.keyboard.press('Enter');

  const answer = page.getByLabel('Ваша відповідь');
  for (let n = 1; n <= 6; n++) {
    await expect(page.getByText(`Питання ${n} з 6`)).toBeVisible();
    await expect(answer).toBeFocused(); // focus moves to the answer for each question
    await page.keyboard.insertText(LONG_ANSWER);
    await page.keyboard.press('Control+Enter');
  }
  await expect(
    page.getByRole('heading', { name: 'Співбесіду завершено' }),
  ).toBeVisible();
});
