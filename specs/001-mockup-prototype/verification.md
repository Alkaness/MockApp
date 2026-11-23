# Перевірка: прототип MockUp

Статус: T001 завершено (локально і в CI); приймання продукту не виконано.
Дата: 21.11.2026. Ревізія: локальний Git (`main`) без комітів і remote.
Середовище: Linux, Node.js 22.19.0, npm 10.9.3, Python 3.12.3;
LLM_PROVIDER=mock, API-ключ відсутній.

## Докази приймання

| Критерій | Метод і вхідні дані | Що спостерігали | Доказ | Статус |
| --- | --- | --- | --- | --- |
| AC-101-AC-105 | e2e у демо-режимі; межі довжини тексту | шаблон без AI-аналізу; 199 символів блокує кнопку; «Змінити» зберігає текст; помилка аналізу з повтором і пропозицією шаблону | tests/e2e/interview.spec.ts | PASS (22.11.2026) |
| AC-201-AC-203, AC-206 (рушій) | Vitest для InterviewEngine | 16/16 PASS: склад 6 слотів, сьоме питання і друге уточнення відхилено, «Не знаю», межа 4000/4001, підроблений стан відхилено | tests/unit/interview-engine.test.ts | PASS (рушій); UI і e2e - T007 |
| FR-009, AC-501 (провайдер) | Vitest: MockProvider з підміненим `fetch`, що падає | 4 типи викликів валідні, детерміновані; мережевих викликів 0 | tests/unit/mock-provider.test.ts | PASS (провайдер); e2e - T009 |
| AC-204, AC-205 | Vitest маршрутів; e2e | одна повторна спроба при невалідному виході моделі; тайм-аут 504 з повтором, відповідь не губиться | tests/unit/api.test.ts, tests/e2e/interview.spec.ts | PASS (22.11.2026) |
| AC-301-AC-305 | Vitest для scoring і схем; e2e | 6 карток з балами за критеріями, загальна оцінка «N,N з 5», пропущене питання з бейджем, дисклеймер; помилка оцінки з повтором | tests/unit/scoring.test.ts, tests/e2e/review-plan.spec.ts | PASS (22.11.2026) |
| AC-401-AC-403 | Vitest для PlanBuilder; e2e | 3-5 тем; усі посилання на екрані є в data/materials/; власні теми без матеріалів з повідомленням | tests/unit/plan-builder.test.ts, tests/e2e/review-plan.spec.ts | PASS (22.11.2026) |
| AC-501 | Playwright: браузер блокує всі запити поза 127.0.0.1:3100 і фіксує їх; сервер `next start` з передзавантаженим `net-guard.mjs` записує кожне TCP-з'єднання не на loopback, teardown валить прогін | 8/8 тестів, зовнішніх запитів браузера 0, з'єднань сервера 0. Перевірка охоронця: засіяний запис валить прогін (exit 1), fetch на 203.0.113.5 записується | tests/e2e/interview.spec.ts, tests/e2e/review-plan.spec.ts, tests/e2e/fixtures.ts, tests/e2e/support/ | PASS (22.11.2026) |
| AC-502 | `npm run demo` без `LLM_API_KEY` | збірка і `next start` на 127.0.0.1:3000; `/` і `/icon.svg` відповідають 200 | scripts/demo.mjs, README.md | PASS (22.11.2026) |
| AC-503 | ручний прогін С1-С4 з таймером | автоматичний С1-С4 триває ~2 с; ручний прогін людиною ще не заміряно | - | NOT RUN (потрібна людина) |

## Автоматичні перевірки

| Команда | Фактичний результат | Що підтверджує |
| --- | --- | --- |
| `sh scripts/check.sh` | EXIT 0: lint, format:check, typecheck, Vitest 6/6, Playwright 1/1 | Каркас проходить усі локальні перевірки в mock-режимі |
| `sh scripts/check.sh` (22.11.2026, T009) | EXIT 0: lint, format:check, typecheck, Vitest 73/73, Playwright 8/8 з охоронцем мережі сервера | Повний сценарій С1-С4 у mock-режимі без зовнішніх з'єднань |
| `npm run build` | EXIT 0 | Продакшн-збірка Next.js працює |
| CI для ревізії 77168fc | PASS: https://github.com/Alkaness/MockApp/actions/runs/44914191580 | ті самі перевірки на чистій машині (приватний репозиторій Alkaness/MockApp) |

### T001: підготовка робочого середовища

Підготовлено Next.js/TypeScript/Tailwind-каркас, конфігурацію середовища, українську
стартову сторінку, Vitest і Playwright smoke-тести, ESLint і Prettier, команди
встановлення, mock-демо та активації Git/AI, CI й README.

| Перевірка | Фактичний результат | Межі |
| --- | --- | --- |
| `npm --cache /tmp/mockapp-npm-cache --fetch-retries=0 --fetch-timeout=15000 run setup` | EXIT 1: EAI_AGAIN registry.npmjs.org; .env створено з mock-налаштуваннями | Пакети не встановлено; package-lock.json ще немає |
| `node --check` для scripts/setup.mjs, scripts/demo.mjs, eslint.config.mjs, postcss.config.mjs | PASS | Лише синтаксис JavaScript, без імпорту залежностей |
| `sh -n` для scripts/check.sh і scripts/setup-repository.sh | PASS | Лише синтаксис shell |
| `python3 tools/ai/session_start.py` | PASS: JSON, кандидат T001, без автоматичного дозволу на задачу | Фактичне підключення Codex-хука ще не активоване |
| Ізольовані smoke-перевірки setup.mjs з підміненим npm у тимчасовому каталозі | PASS: створення .env, збереження наявного .env, вибір install/ci, пропуск завантаження для системного Chromium, зупинка після помилки | Перевірено справжній файловий I/O і керування командами; не встановлення пакетів |
| Ізольовані smoke-перевірки demo.mjs | PASS: build/start у mock-режимі без ключа; невдала збірка не запускає сервер | npm підмінено; справжню збірку не виконано |
| setup-repository.sh у тимчасовій копії | PASS двічі: локальний main, hooksPath, symlink навички, копія хука; без remote і комітів | Не активація в робочому каталозі з обмеженими правами |
| Git ignore у тимчасовому репозиторії | PASS: .env/.env.local/.env.production і згенеровані файли ігноруються; .env.example доступний для Git | Не перевірка робочого .git |
| JSON-конфігурація й локальні посилання кореневих документів | PASS | Лише синтаксис JSON і наявність локальних цілей посилань |
| Запис до .git/.agents/.codex | Каталоги лише для читання | Команда npm run setup:repo призначена для звичайного термінала |
| Збірка, lint, форматування, типи, Vitest, Playwright | NOT RUN | Потребують встановлення npm-залежностей |
| GitHub Actions | NOT RUN | Workflow підготовлено; remote й реального запуску немає |
| Повторний npm ping після явного дозволу користувача | EXIT 1: EAI_AGAIN registry.npmjs.org | Дозвіл у чаті не змінив мережеві обмеження середовища |
| npm run setup із запитом розширених прав | Відхилено сервісом виконання: sandbox_approval=false | Команда не виконувалась; політику хоста неможливо змінити наявними інструментами |
| Повторний `npm run build` на прямий запит завершити перевірку | EXIT 127: `sh: 1: next: not found` | Збірка не почалася: Next.js не встановлено |
| Повторний `npm test` на прямий запит завершити перевірку | EXIT 127: `sh: 1: vitest: not found` | Тести не виконувались: Vitest не встановлено |
| Повторний `npm run setup:repo` | EXIT 1: `.git/branches/: Read-only file system` | Git та інструменти агента не активовано в робочому каталозі |
| Повторний `sh scripts/check.sh` | EXIT 2: `Dependencies are missing. Run npm run setup first.` | Перевірки залишаються заблокованими відсутніми залежностями |

### T001: повторний запуск 21.11.2026 (Claude Code, мережа доступна)

| Перевірка | Фактичний результат | Межі |
| --- | --- | --- |
| `npm ping` | PONG | Реєстр npm доступний |
| `npm run setup` | EXIT 0: залежності встановлено, створено package-lock.json, завантажено Chromium для Playwright | — |
| `npm run setup:repo` | EXIT 0: `git init -b main`, `core.hooksPath=.githooks`, symlink навички, `.codex/hooks.json` | Без remote і комітів; підключення хука в Codex не перевірено |
| `npm run format` | EXIT 0 | — |
| `sh scripts/check.sh` | EXIT 0 | Лише локально |
| `npm run build` | EXIT 0 | — |
| `git check-ignore` | `.env`, `node_modules`, `.next`, `.agents`, `.codex` ігноруються | — |

Перший коміт 1405d76; приватний remote Alkaness/MockApp; CI зелений: https://github.com/Alkaness/MockApp/actions/runs/44914191580. Публікація й платні AI-виклики не виконувались. Публікація й платні AI-виклики не виконувались.

### T002: дані

`tests/unit/data-loader.test.ts`: усі файли `data/` проходять схеми, ваги рубрики дають 1,0,
кожна тема шаблонів має 3-5 матеріалів; невалідні дані відхиляються (реальні файли в
тимчасовому каталозі). `sh scripts/check.sh` EXIT 0.

Автоматична перевірка 21.11.2026: `curl -L` з таймаутом 20 с, усі 34 посилання - HTTP 200.
Це не заміняє перевірку людиною: відкрийте кожне посилання, переконайтеся, що зміст
відповідає темі й рівню junior, і поставте позначку з ім'ям і датою.

| Тема | Матеріал | URL | HTTP | Перевірено людиною |
| --- | --- | --- | --- | --- |
| git | Pro Git (українською) | https://git-scm.com/book/uk/v2 | 200 | [ ] |
| git | Learn Git Branching (українською) | https://learngitbranching.js.org/?locale=uk | 200 | [ ] |
| git | GitHub Docs: About Git | https://docs.github.com/en/get-started/using-git/about-git | 200 | [ ] |
| html-css | MDN: структурування контенту з HTML | https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content | 200 | [ ] |
| html-css | MDN: CSS | https://developer.mozilla.org/en-US/docs/Web/CSS | 200 | [ ] |
| html-css | web.dev: Learn CSS | https://web.dev/learn/css | 200 | [ ] |
| http-rest | MDN: огляд HTTP | https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview | 200 | [ ] |
| http-rest | MDN: методи HTTP-запитів | https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods | 200 | [ ] |
| http-rest | MDN: коди статусу HTTP | https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status | 200 | [ ] |
| http-rest | REST API Tutorial | https://restfulapi.net/ | 200 | [ ] |
| javascript-core | Сучасний підручник JavaScript (українською) | https://uk.javascript.info/ | 200 | [ ] |
| javascript-core | MDN: JavaScript Guide | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide | 200 | [ ] |
| javascript-core | MDN: замикання | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Closures | 200 | [ ] |
| python-core | Офіційний підручник Python | https://docs.python.org/3/tutorial/ | 200 | [ ] |
| python-core | Python: структури даних | https://docs.python.org/3/tutorial/datastructures.html | 200 | [ ] |
| python-core | Python: помилки та винятки | https://docs.python.org/3/tutorial/errors.html | 200 | [ ] |
| python-testing | pytest: Get Started | https://docs.pytest.org/en/stable/getting-started.html | 200 | [ ] |
| python-testing | Python: модуль unittest | https://docs.python.org/3/library/unittest.html | 200 | [ ] |
| python-testing | Python: unittest.mock | https://docs.python.org/3/library/unittest.mock.html | 200 | [ ] |
| qa-fundamentals | ISTQB Certified Tester Foundation Level | https://istqb.org/certifications/certified-tester-foundation-level-ctfl-v4-0/ | 200 | [ ] |
| qa-fundamentals | Atlassian: види тестування ПЗ | https://www.atlassian.com/continuous-delivery/software-testing/types-of-software-testing | 200 | [ ] |
| qa-fundamentals | Guru99: життєвий цикл дефекту | https://www.guru99.com/defect-life-cycle.html | 200 | [ ] |
| react | React: Швидкий старт (українською) | https://uk.react.dev/learn | 200 | [ ] |
| react | React: Thinking in React | https://react.dev/learn/thinking-in-react | 200 | [ ] |
| react | React: Built-in Hooks | https://react.dev/reference/react/hooks | 200 | [ ] |
| sql-databases | PostgreSQL: вступ до мови SQL | https://www.postgresql.org/docs/current/tutorial-sql.html | 200 | [ ] |
| sql-databases | SQLBolt: інтерактивні вправи з SQL | https://sqlbolt.com/ | 200 | [ ] |
| sql-databases | W3Schools: SQL Tutorial | https://www.w3schools.com/sql/ | 200 | [ ] |
| test-automation | Playwright: Getting started | https://playwright.dev/docs/intro | 200 | [ ] |
| test-automation | Selenium: документація | https://www.selenium.dev/documentation/ | 200 | [ ] |
| test-automation | pytest: документація | https://docs.pytest.org/en/stable/ | 200 | [ ] |
| test-design | Guru99: класи еквівалентності і граничні значення | https://www.guru99.com/equivalence-partitioning-boundary-value-analysis.html | 200 | [ ] |
| test-design | Guru99: як писати тест-кейси | https://www.guru99.com/test-case.html | 200 | [ ] |
| test-design | Guru99: вступ до тестування ПЗ | https://www.guru99.com/software-testing-introduction-importance.html | 200 | [ ] |

## Реальний режим (T012)

| Сесія | Шаблон або вакансія | p90 затримки, с | Токени | Вартість, грн | Невалідні відповіді моделі |
| --- | --- | --- | --- | --- | --- |
| 1 | [шаблон] | [ ] | [ ] | [ ] | [ ] |

## Незалежний огляд

[Хто переглядав, обсяг, знахідки, як їх вирішено, що лишилося. Не вигадувати огляд.]

## Ручні й зовнішні перевірки

- 22.11.2026, локально, mock: проходження лише клавіатурою (T007) підтвердив користувач
  («approve»). Скриншоти 4 екранів на 1280 і 375 px без горизонтальної прокрутки.
- 23.11.2026, локально, mock, `npm run demo`: скриншоти для CP-001 (вакансія, підтвердження
  тем, співбесіда, розбір, план) на 1280 і 375 px у `cp-001/`. Перевірено скриптом Playwright:
  `scrollWidth` не більший за ширину вікна, запитів поза 127.0.0.1 немає. Mock дає всім
  відповідям 3 з 5, тому оцінки на розборі однакові.
- Не виконано: ручний прогін С1-С4 людиною з таймером (AC-503); реальний ключ API
  (етап 2); публічного деплою немає.

## Обмеження і контрольна точка

- Охоронець мережі сервера стежить лише за `next start`. `next build` перевіряє реєстр npm
  на security-advisories (`experimental.agentUpgrade`, типово `security`); без мережі
  пише попередження і продовжує. Це крок збірки, а не сценарій, тому лишено увімкненим.
- Охоронець ловить TCP-з'єднання через `net.Socket` (з'єднання за іменем хоста
  записується ще до DNS). Окремі DNS-запити і UDP не перевіряються; сервер їх не використовує.
Локальні перевірки: `sh scripts/check.sh` EXIT 0 (22.11.2026). CI: див. tasks.md, T009.
Завершення T009: не завершено, бракує ручного прогону з таймером (AC-503).
Контрольна точка CP-001: не досягнуто.
