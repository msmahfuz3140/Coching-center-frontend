import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Geist_Mono } from "next/font/google";
import "./globals.css";
import AppShell from "@/components/layout/AppShell";
import { Toaster } from "react-hot-toast";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "PECC LMS",
  title: {
    default: "PECC LMS — Polytechnic Education Coaching Center",
    template: "%s · PECC LMS",
  },
  description:
    "A modern learning platform for polytechnic students — expert-led courses, video lessons, notices and progress tracking in one place.",
  keywords: [
    "PECC LMS",
    "polytechnic coaching",
    "diploma courses",
    "DUET preparation",
    "SSC 9-10",
    "online learning Bangladesh",
  ],
  authors: [{ name: "Polytechnic Education Coaching Center" }],
  creator: "Polytechnic Education Coaching Center",
  appleWebApp: {
    capable: true,
    title: "PECC LMS",
    statusBarStyle: "default",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "PECC LMS",
    title: "PECC LMS — Learn without limits",
    description:
      "Expert-led polytechnic coaching, on-demand video lessons and a modern student dashboard.",
  },
  twitter: {
    card: "summary_large_image",
    title: "PECC LMS — Learn without limits",
    description: "Expert-led polytechnic coaching and a modern student dashboard.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${geistMono.variable} h-full scroll-smooth antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col overflow-x-hidden bg-[var(--background)] text-slate-900">
        {/* Capture the install prompt as early as possible (before hydration) so
            the install banner always has access to the native install dialog. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__peccInstallPrompt=e;window.dispatchEvent(new Event('pecc:install-available'));});`,
          }}
        />
        <AppShell>{children}</AppShell>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3500,
            style: {
              background: "#0f172a",
              color: "#f8fafc",
              borderRadius: "14px",
              fontSize: "13px",
              fontWeight: 600,
              padding: "12px 16px",
              boxShadow: "0 18px 40px -18px rgba(15,23,42,.55)",
            },
            success: { iconTheme: { primary: "#34d399", secondary: "#0f172a" } },
            error: { iconTheme: { primary: "#f87171", secondary: "#0f172a" } },
          }}
        />
      </body>
    </html>
  );
}
