import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Reelix — Mobile video editor",
  description:
    "Reelix is a mobile-first video editor for creators. This web shell is the Phase 1 site placeholder.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
