import type { Metadata, Viewport } from "next";
import { Inter, Montserrat } from "next/font/google";
import "./globals.css";

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-montserrat",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://miramedia.vercel.app"),
  title: {
    default: "MIRΛ — Digital Marketing Agency · Market smarter. Reach higher.",
    template: "%s · MIRΛ",
  },
  description:
    "MIRΛ is a premium digital marketing agency from Howly, Assam — social media management, content & reels, brand identity, performance ads and analytics.",
  icons: {
    icon: [
      { url: "/brand/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/brand/favicon-64.png", sizes: "64x64", type: "image/png" },
    ],
    apple: "/brand/apple-touch-icon.png",
  },
  openGraph: {
    title: "MIRΛ — Digital Marketing Agency",
    description: "Marketing · Identity · Reach · Analytics. Market smarter. Reach higher.",
    url: "https://miramedia.vercel.app",
    siteName: "MIRΛ",
    images: [{ url: "/brand/logo-full.webp", width: 840, height: 714 }],
    locale: "en_IN",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#F7F5F2",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${montserrat.variable} ${inter.variable}`}>
      <body>{children}</body>
    </html>
  );
}
