import type { Metadata } from "next";
import { Inter, Noto_Sans_Sinhala } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const sinhala = Noto_Sans_Sinhala({
  variable: "--font-sinhala",
  subsets: ["sinhala", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Media Suranga Tutes Tracking | සුරංග ගමගේ",
  description: "A/L Mass Media - Suranga Gamage Tute Delivery Tracking System",
  icons: {
    icon: [
      { url: "/icon.png", type: "image/png" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: [
      { url: "/apple-icon.png", type: "image/png" },
    ],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="si"
      className={`${inter.variable} ${sinhala.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-gradient-to-b from-[#DBEAFE] via-[#EFF6FF] to-[#FFFFFF] text-[#0F172A] font-sans leading-relaxed selection:bg-[#FACC15]/40 selection:text-[#0F172A]">
        {children}
      </body>
    </html>
  );
}
