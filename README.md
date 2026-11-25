# MockUp

AI-тренажер технічних співбесід для студентів і джунів: аналіз вакансії,
співбесіда з 6 питань, розбір за рубрикою і план підготовки. Демо без мережі:
`npm run demo`, сценарій показу в `specs/001-mockup-prototype/demo-script.md`.

## Початок роботи

Потрібні Node.js 22.12+ у гілці 22 (або підтримувана новіша LTS-версія), npm,
Python 3 і Git. Для першого встановлення потрібен інтернет.

```sh
nvm use # якщо використовуєте nvm
npm run setup
npm run dev
```

Відкрийте <http://127.0.0.1:3000>.

`npm run setup` створює `.env` з `.env.example`, не перезаписуючи наявний файл,
встановлює залежності й Chromium для Playwright. На першому запуску npm створить
`package-lock.json`; додайте його в Git. Наступні запуски використовують `npm ci`.
Якщо Chromium уже встановлено, можна використати його без завантаження:

```sh
PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run setup
PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run check
```

Playwright не читає `.env` автоматично: передавайте цей необов'язковий шлях через
оточення команди. За замовчуванням використовується браузер Playwright.
У Linux, якщо бракує системних бібліотек Chromium, виконайте
`npx --no-install playwright install --with-deps chromium` у звичайному терміналі.

## Git та інструменти агента

У звичайному терміналі з правом запису до `.git`, `.agents` і `.codex`:

```sh
npm run setup:repo
python3 tools/ai/session_start.py
```

Команда створює локальний Git-репозиторій, якщо його ще немає, підключає
`.githooks/pre-commit` та активує локальну навичку `feature-task` і стартовий хук.
Наявні несумісні налаштування агента зберігаються; скрипт повідомить про конфлікт.
Remote, коміти, GitHub-репозиторій і публікація автоматично не створюються.

У середовищі Codex, де ці каталоги доступні лише для читання, цю команду треба
виконати поза обмеженою сесією. Інструкції проєкту вже доступні в `AGENTS.md`, а
підтримувані вихідні файли інструментів — у `tools/ai/`.

## Команди

| Команда | Призначення |
| --- | --- |
| `npm run dev` | Сервер розробки на 127.0.0.1:3000 |
| `npm run build` | Продакшн-збірка |
| `npm start` | Запуск готової збірки |
| `npm run demo` | Демо: збірка і запуск на http://127.0.0.1:3000 з `LLM_PROVIDER=mock`, без ключа й мережі |
| `npm run lint` | ESLint |
| `npm run format` | Форматування Prettier |
| `npm run typecheck` | Генерація типів Next.js і перевірка TypeScript |
| `npm test` | Unit-тести Vitest |
| `npm run test:e2e` | Playwright, окрема продакшн-збірка на порту 3100 |
| `npm run check` | lint, форматування, типи, unit та e2e |

Демо проходить увесь сценарій: вакансія, співбесіда з 6 питань, розбір і план. Відповіді
детерміновані (mock), API-ключ не потрібен. Порт 3000 має бути вільним.
Системні шрифти не потребують Google Fonts або зовнішніх ресурсів.

## Структура

```text
app/                              Next.js App Router і стилі
src/ui/copy.uk.ts                  Українські тексти інтерфейсу
src/server/environment.ts         Валідація конфігурації
tests/unit/                       Vitest
tests/e2e/                        Playwright
scripts/                          Встановлення, запуск і перевірки
.github/workflows/ci.yml           GitHub Actions у mock-режимі
specs/001-mockup-prototype/        Канонічні SDD-документи
memory/                           Принципи, рішення й передача роботи
tools/ai/                         Навичка й хуки агента
```

Рубрики, шаблони й матеріали в `data/` додаються в T002. Початкові `spec.md`,
`plan.md` і `tasks.md` у корені тепер ведуть до канонічних документів.

## Перевірки та поточний стан

Після встановлення залежностей виконайте:

```sh
npm run format
npm run check
```

CI повторює `sh scripts/check.sh`, використовує тільки mock-режим і потребує
закоміченого `package-lock.json`. Після завантаження на GitHub запуститься workflow;
локальний результат не означає, що CI вже пройшов.

Під час підготовки цього каркаса доступ npm до мережі був заблокований
(`EAI_AGAIN registry.npmjs.org`), а `.git`, `.agents`, `.codex` — лише для читання.
Тому залежності, lockfile, повні перевірки й активація інструментів ще потребують
запуску наведених команд у звичайному терміналі. Фактичні результати —
у [verification.md](specs/001-mockup-prototype/verification.md).

Ключі живуть лише в ігнорованому `.env`; реальний AI ще не підключено.
Поточний обсяг і наступні дії — у [memory/development.md](memory/development.md),
задачі — у [tasks.md](specs/001-mockup-prototype/tasks.md).
