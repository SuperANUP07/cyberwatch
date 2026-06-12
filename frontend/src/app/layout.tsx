import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Providers } from '@/components/layout/Providers'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

export const metadata: Metadata = {
  title: {
    default: 'CyberWatch India — Global Cyber Security Intelligence',
    template: '%s | CyberWatch India',
  },
  description:
    'Real-time cyber security intelligence platform. Aggregating threats, CVEs, scams, and security news with India focus.',
  keywords: [
    'cyber security', 'threat intelligence', 'CERT-In', 'India cybersecurity',
    'CVE tracker', 'ransomware', 'phishing alerts', 'OSINT', 'IOC',
  ],
  authors: [{ name: 'CyberWatch Team' }],
  creator: 'CyberWatch India',
  robots: { index: true, follow: true },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: 'https://cyberwatch.in',
    siteName: 'CyberWatch India',
    title: 'CyberWatch India — Global Cyber Security Intelligence',
    description: 'Real-time cyber threat intelligence with India focus.',
    images: [{ url: '/og-image.png', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CyberWatch India',
    description: 'Real-time global cyber threat intelligence',
    images: ['/og-image.png'],
  },
  themeColor: '#0a0e1a',
  colorScheme: 'dark',
  manifest: '/manifest.json',
  icons: {
    icon: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
