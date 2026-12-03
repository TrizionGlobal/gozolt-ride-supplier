import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { Toaster } from 'sonner';
import { AntdProvider } from '@/providers/antd-provider';
import { NetworkStatusModal } from '@/components/ui/network-status-modal';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Gozolt Supplier Portal',
  description: 'Gozolt ride-hailing supplier management portal',
  icons: {
    icon: '/logo-v2.png',
    apple: '/logo-v2.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <AntdProvider>
          {children}
          <Toaster
            theme="dark"
            position="top-right"
            richColors
          />
          <NetworkStatusModal />
        </AntdProvider>
      </body>
    </html>
  );
}
