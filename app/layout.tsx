import type { Metadata, Viewport } from "next";
import { Inter, Poppins } from "next/font/google";
import "./globals.css";
import { SCHOOL_NAME } from "@/lib/config";
import { PWARegister } from "@/components/PWARegister";

const sans = Inter({ subsets: ["latin"], variable: "--font-sans" });
const heading = Poppins({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-heading",
});

export const metadata: Metadata = {
  title: {
    default: `${SCHOOL_NAME} | Online Voting System`,
    template: `%s | ${SCHOOL_NAME}`,
  },
  description: `Secure online voting platform for ${SCHOOL_NAME} student elections.`,
  applicationName: "MOMA Vote",
  appleWebApp: {
    capable: true,
    title: "MOMA Vote",
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1E3A8A",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${heading.variable}`}>
      <body className="font-sans">
        {children}
        <PWARegister />
      </body>
    </html>
  );
}
