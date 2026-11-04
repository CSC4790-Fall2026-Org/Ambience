import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MusicVibe API",
  description: "Backend for the MusicVibe app",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}