import type { Metadata, Viewport } from 'next';
import { Barlow_Condensed, Be_Vietnam_Pro } from 'next/font/google';
import { SystemToastProvider } from '@/components/system-ui/SystemToastProvider';
import { OfflineManager } from '@/components/system-ui/OfflineManager';
import { ThemeProvider } from '@/components/system-ui/ThemeProvider';
import { BRAND_NAME, PLATFORM_NAME } from '@/lib/copy/system-copy';
import './globals.css';

const barlowCondensed = Barlow_Condensed({
  variable: '--font-barlow',
  subsets: ['latin', 'vietnamese'],
  weight: ['600', '700', '800'],
});

const beVietnamPro = Be_Vietnam_Pro({
  variable: '--font-be-vietnam',
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: `${PLATFORM_NAME} — ${BRAND_NAME}`,
  description: `Nền tảng huấn luyện trực tuyến chính thức của ${BRAND_NAME} — Theo dõi tiến độ tối giản, kỷ luật và hiệu suất bền vững.`,
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: PLATFORM_NAME,
  },
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F3F5F9' },
    { media: '(prefers-color-scheme: dark)', color: '#070612' },
  ],
};

const THEME_INIT_SCRIPT = `(function(){try{var k="the18-theme";var t=localStorage.getItem(k)||localStorage.getItem("18pl-theme");if(t!=="miami_vice"&&t!=="system_dark"&&t!=="system_light"){t="miami_vice";}document.documentElement.dataset.theme=t;var m=document.querySelector('meta[name="color-scheme"]');if(m){m.content=t==="system_light"?"light":"dark";}}catch(e){document.documentElement.dataset.theme="miami_vice";}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      data-theme="miami_vice"
      suppressHydrationWarning
      className={`${barlowCondensed.variable} ${beVietnamPro.variable} h-full antialiased`}
    >
      <head>
        <meta name="color-scheme" content="dark light" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <SystemToastProvider>
            {children}
            <OfflineManager />
          </SystemToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
