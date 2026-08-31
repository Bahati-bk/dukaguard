import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "next-themes";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "DukaGuard — Agricultural Input Authentication Platform",
  description: "Protecting Uganda's farmers from counterfeit agricultural inputs. Verify products, check dealer trust, and report counterfeits.",
  keywords: ["DukaGuard", "Uganda", "agriculture", "counterfeit", "authentication", "dealer trust", "farmers"],
  authors: [{ name: "DukaGuard Team" }],
  openGraph: {
    title: "DukaGuard — Agricultural Input Authentication Platform",
    description: "Protecting Uganda's farmers from counterfeit agricultural inputs. Verify products, check dealer trust, and report counterfeits.",
    siteName: "DukaGuard",
    type: "website",
  },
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
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
          {children}
        </ThemeProvider>
        <Toaster />
      </body>
    </html>
  );
}
