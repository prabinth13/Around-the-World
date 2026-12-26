import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'Around the World | Play together', description: 'A little world for friends everywhere.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
