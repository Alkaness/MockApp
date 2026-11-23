import { expect, LONG_ANSWER, test } from './fixtures';

// FR-014 (T015): a reload keeps the interview, the draft answer and the review.
test('reload restores the interview and the review without new model calls', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Junior QA/ }).click();
  await page.getByRole('button', { name: 'Почати співбесіду' }).click();
  await page.getByRole('button', { name: 'Почати', exact: true }).click();

  for (let n = 1; n <= 2; n++) {
    await expect(page.getByText(`Питання ${n} з 6`)).toBeVisible();
    await page.getByLabel('Ваша відповідь').fill(LONG_ANSWER);
    await page.getByRole('button', { name: 'Надіслати відповідь' }).click();
  }
  await expect(page.getByText('Питання 3 з 6')).toBeVisible();
  const question = await page.getByRole('heading', { level: 1 }).innerText();
  await page.getByLabel('Ваша відповідь').fill('Чернетка відповіді');

  const turns: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/api/interview/')) turns.push(r.url());
  });
  await page.reload();
  await expect(page.getByText('Питання 3 з 6')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(question);
  await expect(page.getByLabel('Ваша відповідь')).toHaveValue(
    'Чернетка відповіді',
  );
  expect(turns).toEqual([]);

  // A short answer gets a follow-up in the mock; it must survive a reload too.
  await page.getByRole('button', { name: 'Надіслати відповідь' }).click();
  await expect(page.getByText('Уточнення')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Уточнення')).toBeVisible();
  await page.getByRole('button', { name: 'Не знаю' }).click();

  for (let n = 4; n <= 6; n++) {
    await expect(page.getByText(`Питання ${n} з 6`)).toBeVisible();
    await page.getByRole('button', { name: 'Не знаю' }).click();
  }
  await page.getByRole('button', { name: 'Перейти до розбору' }).click();
  await expect(page.locator('article')).toHaveCount(6);

  turns.length = 0;
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Розбір відповідей' }),
  ).toBeVisible();
  await expect(page.locator('article')).toHaveCount(6);
  expect(turns).toEqual([]);
});
