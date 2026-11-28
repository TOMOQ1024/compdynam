import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Analytics } from "@vercel/analytics/react";
import "@fontsource-variable/roboto-mono";
import "./globals.css";

const description = "複素関数の反復を WebGL で描画し、初期値や数式を変えながら観察できるアプリです。";

export const metadata: Metadata = {
  metadataBase: new URL("https://compdynam.tomoq.net"),
  title: "CompDynam",
  description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "ja_JP",
    url: "/",
    siteName: "CompDynam",
    title: "CompDynam",
    description,
  },
};

export const viewport: Viewport = {
  colorScheme: "light dark",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ja">
      <body>
        <noscript>CompDynam を利用するには JavaScript と WebGL 2 を有効にしてください。</noscript>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
