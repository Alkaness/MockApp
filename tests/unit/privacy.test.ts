import { describe, expect, it } from 'vitest';
import { redactContacts } from '@/server/privacy';

describe('redactContacts (FR-015)', () => {
  it.each(['hr.team+jobs@company.com.ua', 'Ivan_Petrenko@gmail.com'])(
    'removes email %s',
    (email) => {
      expect(redactContacts(`Пишіть на ${email}, чекаємо.`)).toBe(
        'Пишіть на [email приховано], чекаємо.',
      );
    },
  );

  it.each([
    '+380 67 123 45 67',
    '+38 (067) 123-45-67',
    '(067) 123 4567',
    '067-123-45-67',
    '0671234567',
    '380671234567',
    '+48 512 345 678',
  ])('removes phone %s', (phone) => {
    expect(redactContacts(`Телефон: ${phone}.`)).toBe(
      'Телефон: [телефон приховано].',
    );
  });

  it('keeps salaries, dates, experience and versions', () => {
    const text =
      'Зарплата 25 000 - 35 000 грн, від 1 000 $. Досвід 1-2 роки, старт 2026-12-01, Python 3.12, офіс 5 днів.';
    expect(redactContacts(text)).toBe(text);
  });
});
