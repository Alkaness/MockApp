import { expect, test } from '@playwright/test';

test('renders the Ukrainian starter page', async ({ context, page }) => {
  const externalRequests: string[] = [];
  const pageErrors: string[] = [];

  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://127.0.0.1:3100') {
      externalRequests.push(url.origin);
      await route.abort();
      return;
    }
    await route.continue();
  });
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto('/');
  await expect(page).toHaveTitle('MockUp — практика технічних співбесід');
  await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
  await expect(
    page.getByRole('heading', { name: 'Тренуйтеся відповідати впевнено.' }),
  ).toBeVisible();
  await expect(page.getByText('Тренажер готується до запуску.')).toBeVisible();
  await expect(page.getByText(/Не додавайте персональні дані/)).toBeVisible();
  await page.waitForLoadState('networkidle');

  expect(pageErrors).toEqual([]);
  expect(externalRequests).toEqual([]);
});
