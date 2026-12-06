import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import BackToTop from "@/components/BackToTop";
import { getStaffSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  weight: ["600", "700"],
  display: "swap",
});
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://absar-medical-clinic.vercel.app"),
  title: {
    default: "Absar Medical Clinic (AMC) | Healthcare in Rustam, Mardan",
    template: "%s | Absar Medical Clinic (AMC)",
  },
  description:
    "Absar Medical Clinic at Shereen Khan Chowk, Rustam, District Mardan provides medical consultations, diagnostic laboratory testing, and an in-house pharmacy.",
  openGraph: {
    type: "website",
    locale: "en_PK",
    url: "https://absar-medical-clinic.vercel.app",
    siteName: "Absar Medical Clinic (AMC)",
    title: "Absar Medical Clinic (AMC) — Comprehensive Healthcare, Closer to Home",
    description:
      "Accessible medical consultations, laboratory tests, and pharmacy services in Rustam, District Mardan, Khyber Pakhtunkhwa.",
  },
  icons: {
    icon: "/favicon.ico?v=2",
    shortcut: "/favicon.ico?v=2",
    apple: "/favicon.png?v=2",
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = getStaffSession();
  const staffName = session?.name || "";

  // Verified clinic phone / address / timings from Admin settings.
  let phone = "0315-8306218";
  let address = "Shereen Khan Chowk, Rustam, District Mardan, Khyber Pakhtunkhwa";
  let timings = "9:00 AM \u2013 6:00 PM, Monday to Saturday";

  try {
    const settings = await prisma.clinicSetting.findMany();
    const get = (k: string, d: string) => settings.find((s) => s.key === k)?.value || d;
    phone = get("clinicPhone", phone);
    address = get("clinicAddress", address);
    timings = get("clinicTimings", timings);
  } catch {
    // Database unavailable: fall back to verified defaults.
  }

  return (
    <html lang="en">
      <body className={`${fraunces.variable} ${inter.variable} min-h-screen flex flex-col bg-amc-surface text-amc-ink`}>
        <SiteHeader staffName={staffName} phone={phone} address={address} timings={timings} />
        <main className={`flex-1 w-full max-w-7xl mx-auto px-3 sm:px-4 py-5 sm:py-6 ${session ? "pb-64 sm:pb-64" : ""}`}>{children}</main>
        <SiteFooter phone={phone} address={address} timings={timings} />
        <BackToTop />
      </body>
    </html>
  );
}
