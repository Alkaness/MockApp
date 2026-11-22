import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { copy } from '@/ui/copy.uk';

// Small presentational pieces from the T003 design (design-handoff.md, «Компоненти»).

const focus =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

const buttonKinds = {
  primary:
    'bg-primary text-white hover:bg-primary-hover disabled:bg-subtle disabled:text-faint',
  secondary:
    'border border-line bg-surface text-ink hover:bg-subtle disabled:text-faint',
};

export function Button({
  kind = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  kind?: keyof typeof buttonKinds;
}) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-5 py-3 text-[15px] font-semibold disabled:cursor-not-allowed ${buttonKinds[kind]} ${focus} ${className}`}
      {...props}
    />
  );
}

const badgeTones = {
  neutral: 'bg-subtle text-muted',
  primary: 'bg-primary-soft text-primary',
  amber: 'bg-amber-soft text-amber',
};

export function Badge({
  tone = 'neutral',
  children,
}: {
  tone?: keyof typeof badgeTones;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[13px] leading-[18px] font-semibold ${badgeTones[tone]}`}
    >
      {children}
    </span>
  );
}

export function Spinner() {
  return (
    <span
      aria-hidden
      className="inline-block size-[18px] animate-spin rounded-full border-[2.5px] border-current border-t-transparent"
    />
  );
}

/** Error banner with an optional action; role=alert so screen readers announce it. */
export function ErrorAlert({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-4 rounded-lg border border-error/20 bg-error-soft px-4 py-3.5"
    >
      <span className="h-5 w-1 shrink-0 rounded-sm bg-error" aria-hidden />
      <div className="min-w-0 flex-1 text-[15px] font-medium text-error">
        {children}
      </div>
      {action}
    </div>
  );
}

export function InfoNote({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center gap-4 rounded-lg border border-line bg-subtle px-4 py-3.5 text-[15px] text-muted">
      <span className="h-5 w-1 shrink-0 rounded-sm bg-muted" aria-hidden />
      {children}
    </p>
  );
}

/** Logo variant B «Монограма» (Figma node 621:1046); same artwork as app/icon.svg. */
function Logo() {
  return (
    <svg viewBox="0 0 40 40" className="size-7" aria-hidden>
      <path
        d="M12 4h16a8 8 0 0 1 8 8v10a8 8 0 0 1-8 8H17l-7 6v-6.6A8 8 0 0 1 4 22V12a8 8 0 0 1 8-8z"
        className="fill-primary"
      />
      <path
        d="M12 22.5V12.5l8 7 8-7v10"
        fill="none"
        stroke="#fff"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx="33.5"
        cy="6.5"
        r="5"
        fill="#f2a93b"
        stroke="#fff"
        strokeWidth="2.5"
      />
    </svg>
  );
}

export function Header({ step }: { step: 1 | 2 | 3 | 4 }) {
  return (
    <header className="flex items-center justify-between gap-4 border-b border-line bg-surface px-4 py-3.5 sm:px-10 sm:py-[18px]">
      <div className="flex items-center gap-2.5">
        <Logo />
        <span className="text-lg font-bold">{copy.brand}</span>
      </div>
      <p className="text-[13px] font-medium text-muted sm:hidden">
        {copy.stepOf(step, copy.steps.length, copy.steps[step - 1])}
      </p>
      <ol className="hidden items-center gap-1.5 sm:flex">
        {copy.steps.map((name, i) => {
          const n = i + 1;
          const active = n === step;
          const reached = n <= step;
          return (
            <li
              key={name}
              aria-current={active ? 'step' : undefined}
              className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-sm ${active ? 'bg-primary-soft font-semibold text-primary' : reached ? 'font-medium' : 'font-medium text-muted'}`}
            >
              <span
                className={`grid size-5 place-items-center rounded-full text-xs font-bold ${reached ? 'bg-primary text-white' : 'bg-subtle text-muted'}`}
              >
                {n}
              </span>
              {name}
            </li>
          );
        })}
      </ol>
    </header>
  );
}
