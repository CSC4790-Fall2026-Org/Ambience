import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ambience API",
  description: "Backend for the Ambience app",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}