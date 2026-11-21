import { copy } from '@/ui/copy.uk';

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-16">
      <p className="mb-6 text-sm font-semibold tracking-widest text-indigo-700">
        {copy.brand}
      </p>
      <h1 className="text-4xl leading-tight font-semibold tracking-tight text-slate-950 sm:text-6xl">
        {copy.heading}
      </h1>
      <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600">
        {copy.description}
      </p>
      <p className="mt-10 rounded-xl border border-slate-200 bg-white p-5 text-slate-700">
        {copy.status}
      </p>
      <p className="mt-8 text-sm leading-relaxed text-slate-600">
        {copy.privacy}
      </p>
    </main>
  );
}
