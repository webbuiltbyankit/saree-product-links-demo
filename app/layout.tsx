import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Saree House | Curated Sarees",
  description: "A simple saree product-link demonstration shop.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
