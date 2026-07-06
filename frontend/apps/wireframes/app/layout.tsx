import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./_components/Providers";

export const metadata: Metadata = {
  title: "Wireframes — Best Renter",
  description: "Internal design reference",
  icons: { icon: "/favicon.ico" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
