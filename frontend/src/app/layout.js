import { Fraunces, Instrument_Sans } from 'next/font/google';
import '@/styles/globals.css';

const display = Fraunces({
  subsets: ['latin'],
  axes: ['opsz', 'SOFT'],
  variable: '--font-fraunces',
  display: 'swap',
});

const body = Instrument_Sans({
  subsets: ['latin'],
  variable: '--font-instrument',
  display: 'swap',
});

export const metadata = {
  title: 'Forecastly | Weather in a sentence',
  description:
    'Search any city for a plain-language weather summary, the next 24 hours, the week ahead and air quality.',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#1f3a66',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
