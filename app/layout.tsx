import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { copy } from '@/ui/copy.uk';
import './globals.css';

export const metadata: Metadata = {
  title: copy.title,
  description: copy.description,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="uk">
      <body>{children}</body>
    </html>
  );
}
