import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "ChatGPT_LunarTides",
  description: "A Supabase-backed tidal object manager with a live lunar diagram preview."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
