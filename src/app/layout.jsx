import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/components/AuthProvider';
import { ThemeProvider } from '@/components/ThemeProvider';
import { ToastProvider } from '@/components/Toast';
import { TransisiHalaman } from '@/components/TransisiHalaman';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata = {
  title: 'Kilora Laundry — Sistem Manajemen Laundry Kiloan & Satuan',
  description: 'Aplikasi operasional kasir dan admin untuk laundry kiloan serta layanan satuan.',
  icons: {
    icon: [
      { url: '/kilora-icon.png', type: 'image/png', sizes: '640x640' },
    ],
    shortcut: '/kilora-icon.png',
    apple: [
      { url: '/kilora-icon.png', type: 'image/png', sizes: '640x640' },
    ],
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('kilora-theme');var v=(t==='light'||t==='dark')?t:'dark';document.documentElement.setAttribute('data-theme',v);var m=document.querySelector('meta[name="color-scheme"]');if(m)m.setAttribute('content',v);}catch(e){document.documentElement.setAttribute('data-theme','dark');}})();`;

export default function RootLayout({ children }) {
  return (
    <html
      lang="id"
      data-theme="dark"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <meta name="color-scheme" content="dark" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full bg-[var(--background)] text-[var(--foreground)] transition-colors duration-300">
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <TransisiHalaman>{children}</TransisiHalaman>
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
