import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Imposter Interviewer',
  description: 'AI mock interviewer using real questions from the web',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
