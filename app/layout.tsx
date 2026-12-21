import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Saree House | Timeless Sarees for Every Occasion",
  description:
    "Discover thoughtfully selected sarees, timeless craftsmanship, and a drape for every occasion.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
