import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { NextIntlClientProvider } from '@/components/IntlClientProvider';
import { cookies } from 'next/headers';
import WatermarkWrapper from "@/components/WatermarkWrapper";
import { ThemeProvider } from "@/contexts/ThemeContext";
import "./globals.css";
import zhMessages from '@/locales/zh.json';
import enMessages from '@/locales/en.json';

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#111827" },
  ],
};

export const metadata: Metadata = {
  title: "项目管理系统",
  description: "基于Next.js的全功能项目管理系统 - 支持PC/Mac/移动端多平台",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "项目管理系统",
    statusBarStyle: "black-translucent",
  },
  formatDetection: {
    telephone: false,
  },
  other: {
    "mobile-web-app-capable": "yes",
    "msapplication-TileColor": "#111827",
    "msapplication-config": "/browserconfig.xml",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const locale = cookieStore.get('locale')?.value || 'zh';
  const messages = locale === 'zh' ? zhMessages : enMessages;

  return (
    <html lang={locale}>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <NextIntlClientProvider locale={locale} messages={messages} timeZone="Asia/Shanghai">
          <ThemeProvider>
            <WatermarkWrapper />
            {children}
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
