import { readdirSync, readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { parse } from 'yaml';
import { expect, LONG_ANSWER, test } from './fixtures';

const VACANCY =
  'Шукаємо Junior Python Backend Developer у продуктову команду. Ви будете розробляти REST API на Python, писати SQL-запити до PostgreSQL, покривати код тестами pytest і працювати з Git у команді з code review. Очікуємо знання основ Python.';

const dataUrls = new Set(
  readdirSync('data/materials').flatMap((file) =>
    (
      parse(readFileSync(`data/materials/${file}`, 'utf8')) as {
        items: { url: string }[];
      }
    ).items.map((i) => i.url),
  ),
);

const alert = (page: Page) => page.getByRole('alert').filter({ hasText: /\S/ });

async function finishInterview(page: Page, skipSlots: number[] = []) {
  await page.getByRole('button', { name: 'Почати', exact: true }).click();
  for (let n = 1; n <= 6; n++) {
    await expect(page.getByText(`Питання ${n} з 6`)).toBeVisible();
    if (skipSlots.includes(n)) {
      await page.getByRole('button', { name: 'Не знаю' }).click();
    } else {
      await page.getByLabel('Ваша відповідь').fill(LONG_ANSWER);
      await page.getByRole('button', { name: 'Надіслати відповідь' }).click();
    }
  }
  await page.getByRole('button', { name: 'Перейти до розбору' }).click();
}

test('C1-C4: review with 6 cards, plan with materials only from data, new attempt', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Junior Python Backend/ }).click();
  await page.getByRole('button', { name: 'Почати співбесіду' }).click();
  await finishInterview(page, [5]);

  // Screen 3 (AC-301, AC-304, AC-305).
  await expect(
    page.getByRole('heading', { name: 'Розбір відповідей' }),
  ).toBeVisible();
  await expect(page.getByText('Загальна оцінка')).toBeVisible();
  await expect(
    page.getByText(
      'Оцінка тренажера, а не прогноз результату реальної співбесіди',
    ),
  ).toBeVisible();
  const cards = page.locator('article');
  await expect(cards).toHaveCount(6);
  await expect(
    cards.nth(4).getByText('Пропущено', { exact: true }),
  ).toBeVisible();
  await expect(cards.nth(0).getByText('Правильність')).toBeVisible();

  const toggle = cards
    .nth(0)
    .getByRole('button', { name: 'Показати відповідь і пояснення' });
  await toggle.click();
  await expect(cards.nth(0).getByText(LONG_ANSWER)).toBeVisible();
  await expect(
    cards.nth(0).getByRole('heading', { name: 'Приклад сильної відповіді' }),
  ).toBeVisible();
  await cards
    .nth(4)
    .getByRole('button', { name: 'Показати приклад сильної відповіді' })
    .click();
  await expect(
    cards.nth(4).getByRole('heading', { name: 'Приклад сильної відповіді' }),
  ).toBeVisible();

  // Screen 4 (AC-401, AC-402).
  await page.getByRole('button', { name: 'План підготовки' }).click();
  await expect(
    page.getByRole('heading', { name: 'План підготовки' }),
  ).toBeVisible();
  const items = page.locator('article');
  await expect(items.first().getByText('Що вивчити')).toBeVisible();
  const count = await items.count();
  expect(count).toBeGreaterThanOrEqual(3);
  expect(count).toBeLessThanOrEqual(5);
  await expect(items.first().getByText('Чому ця тема в плані')).toBeVisible();
  await expect(items.first().getByText('Що вивчити')).toBeVisible();
  const hrefs = await page
    .locator('article a')
    .evaluateAll((links) => links.map((a) => a.getAttribute('href')));
  expect(hrefs.length).toBeGreaterThan(0);
  for (const href of hrefs) expect(dataUrls).toContain(href);

  await page.getByRole('button', { name: 'Переглянути розбір' }).click();
  await expect(page.locator('article')).toHaveCount(6); // no second evaluation needed
  await page.getByRole('button', { name: 'План підготовки' }).click();
  await page
    .getByRole('button', { name: 'Пройти ще одну співбесіду з цих тем' })
    .click();
  await expect(page.getByText('Питання 1 з 6')).toBeVisible();
});

test('custom topics show the no-materials message (AC-403)', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByLabel('Текст вакансії').fill(VACANCY);
  await page.getByRole('button', { name: 'Почати співбесіду' }).click();
  await finishInterview(page, [1, 2, 3, 4, 5, 6]);
  await page.getByRole('button', { name: 'План підготовки' }).click();
  await expect(
    page.getByText('Матеріали для цієї теми ще не додано').first(),
  ).toBeVisible();
  await expect(page.getByText('Власна тема').first()).toBeVisible();
});

test('evaluation error shows retry and keeps the answers', async ({ page }) => {
  await page.route('**/api/interview/evaluate', (route) =>
    route.fulfill({
      status: 502,
      json: {
        error: {
          code: 'llm_invalid',
          message: 'AI повернув некоректну відповідь.',
        },
      },
    }),
  );
  await page.goto('/');
  await page.getByRole('button', { name: /Junior QA Engineer/ }).click();
  await page.getByRole('button', { name: 'Почати співбесіду' }).click();
  await finishInterview(page);
  await expect(alert(page)).toContainText('AI повернув некоректну відповідь.');
  await expect(page.getByText(/Ваші відповіді збережено/)).toBeVisible();

  await page.unroute('**/api/interview/evaluate');
  await alert(page).getByRole('button', { name: 'Спробувати ще раз' }).click();
  await expect(page.locator('article')).toHaveCount(6);
});
