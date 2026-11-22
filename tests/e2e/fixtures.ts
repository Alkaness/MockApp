import { test as base, expect } from '@playwright/test';

/** Blocks every request outside the app (AC-501) and fails on page errors. */
export const test = base.extend<{ guard: void }>({
  guard: [
    async ({ context, page, baseURL }, use) => {
      const external: string[] = [];
      const pageErrors: string[] = [];
      await context.route('**/*', async (route) => {
        const url = new URL(route.request().url());
        if (url.origin !== new URL(baseURL!).origin) {
          external.push(url.origin);
          await route.abort();
          return;
        }
        await route.fallback();
      });
      page.on('pageerror', (error) => pageErrors.push(error.message));
      await use();
      expect(pageErrors).toEqual([]);
      expect(external).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

// The mock provider asks a follow-up for answers under 80 characters.
export const LONG_ANSWER =
  'Я б почав з визначення ключових понять, потім навів приклад з навчального проєкту і пояснив обмеження підходу.';
