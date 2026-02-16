import type { Metadata } from 'next';
import { Inter, Poppins } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import GoogleAuthWrapper from '@/components/providers/GoogleAuthWrapper';
import Navbar from '@/components/layout/Navbar';

// ---------------------------------------------------------------------------
// Font
// ---------------------------------------------------------------------------

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  display: 'swap',
  variable: '--font-poppins',
});

// ---------------------------------------------------------------------------
// Metadata
// ---------------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'DiaperDad - Community for Fathers',
  description:
    'A supportive online community for fathers. Share experiences, get advice, join groups, and connect with other dads on the journey of fatherhood.',
  keywords: [
    'dad community',
    'fatherhood',
    'parenting',
    'dad advice',
    'dad groups',
    'father support',
  ],
  authors: [{ name: 'DiaperDad' }],
  openGraph: {
    title: 'DiaperDad - Community for Fathers',
    description:
      'A supportive online community for fathers. Share experiences, get advice, and connect with other dads.',
    type: 'website',
    locale: 'en_US',
    siteName: 'DiaperDad',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'DiaperDad - Community for Fathers',
    description:
      'A supportive online community for fathers. Share experiences, get advice, and connect with other dads.',
  },
};

// ---------------------------------------------------------------------------
// Root Layout
// ---------------------------------------------------------------------------

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${poppins.variable}`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem('theme')==='dark')document.documentElement.classList.add('dark')}catch(e){}`,
          }}
        />
      </head>
      <body className={`${inter.className} min-h-screen`}>
        <ThemeProvider>
          <AuthProvider>
            <GoogleAuthWrapper>
              <Navbar />
              <main className="pt-16">{children}</main>
            </GoogleAuthWrapper>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
