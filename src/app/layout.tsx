import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import BackToTop from "@/components/BackToTop";
import { cookies } from "next/headers";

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
  title: "Absar Medical Clinic (AMC) | Rustam, Mardan",
  description:
    "Doctor consultations, diagnostic laboratory, and in-house pharmacy for Absar Medical Clinic in Rustam, Mardan, Khyber Pakhtunkhwa.",
  icons: {
    icon: "/favicon.ico?v=2",
    shortcut: "/favicon.ico?v=2",
    apple: "/favicon.png?v=2",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const staffCookie = cookies().get("amc-staff")?.value || "";
  const staffName = staffCookie ? decodeURIComponent(staffCookie.split(":").slice(2).join(":")) : "";

  return (
    <html lang="en">
      <body className={`${fraunces.variable} ${inter.variable} min-h-screen flex flex-col bg-white text-amc-navy`}>
        <SiteHeader staffName={staffName} />
        <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-4 py-5 sm:py-6">{children}</main>
        <SiteFooter />
        <BackToTop />
      </body>
    </html>
  );
}
