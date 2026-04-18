import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import { GlobalLayout } from "@/components/layout/GlobalLayout";
import "./globals.css";

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "Optima",
  description: "Optimized Project Manager",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={jetbrainsMono.variable}>
      <body className="antialiased">
        <GlobalLayout>{children}</GlobalLayout>
      </body>
    </html>
  );
}
