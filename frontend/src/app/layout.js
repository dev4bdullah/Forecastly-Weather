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
  metadataBase: new URL('https://forecastly-weather-website.vercel.app'),
  title: 'Forecastly | Weather in a sentence',
  description:
    'Search any city for a plain-language weather summary, the next 24 hours, the week ahead and air quality.',
  openGraph: {
    title: 'Forecastly | Weather in a sentence',
    description:
      'Search any city for a plain-language weather summary, the next 24 hours, the week ahead and air quality.',
    type: 'website',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Forecastly weather dashboard',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Forecastly | Weather in a sentence',
    description:
      'Search any city for a plain-language weather summary, the next 24 hours, the week ahead and air quality.',
    images: ['/og-image.png'],
  },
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
