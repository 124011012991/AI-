import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster as SonnerToaster } from "sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CareBridge AI — Capacity Recovery Intelligence",
  description:
    "AI-powered hospital discharge coordination & capacity recovery platform. Recover the beds you already have.",
  keywords: [
    "CareBridge AI",
    "hospital capacity",
    "discharge coordination",
    "bed recovery",
    "healthcare AI",
  ],
  authors: [{ name: "CareBridge AI" }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <SonnerToaster
          position="top-right"
          toastOptions={{
            classNames: {
              toast: 'bg-white border border-slate-200 text-slate-900 shadow-lg rounded-xl',
              title: 'font-medium text-slate-900',
              description: 'text-slate-600 text-sm',
              error: 'bg-red-50 border-red-200 text-red-900',
              success: 'bg-emerald-50 border-emerald-200 text-emerald-900',
            },
          }}
        />
      </body>
    </html>
  );
}
