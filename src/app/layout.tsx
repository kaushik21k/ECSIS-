import type { Metadata } from "next";
import { Manrope, Syne } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import AppShell from "@/components/AppShell";
import BackgroundRays from "@/components/BackgroundRays";

const primary = Manrope({
  variable: "--font-primary",
  subsets: ["latin"],
});

const secondary = Syne({
  variable: "--font-secondary",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ECSIS — Engineering College Student Intelligence System",
  description: "Unified platform for student performance, predictions, and analytics.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${primary.variable} ${secondary.variable} antialiased`}>
        <AuthProvider>
          <BackgroundRays />
          <AppShell>{children}</AppShell>
        </AuthProvider>
      </body>
    </html>
  );
}
