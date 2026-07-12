import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Vortex AI - Lead Importer Workspace",
  description: "Enterprise Semantic CRM Lead Importer Engine",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        {/* Force-hides the Next.js Dev/Turbopack Toast Button Overlay completely */}
        <style dangerouslySetInnerHTML={{__html: `
          [id^="__next-devtools"], 
          .nextjs-toast-errors-parent, 
          [data-nextjs-dialog-overlay],
          [data-turbopack-feedback] { 
            display: none !important; 
            width: 0 !important; 
            height: 0 !important; 
            opacity: 0 !important; 
            pointer-events: none !important; 
          }
        `}} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}