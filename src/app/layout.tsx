import type { Metadata } from "next";
import { JournalShell } from "@/components/journal-shell";
import { siteConfig } from "@/config/site";
import { DevelopmentScene } from "@/domains/journal/development";
import { configured } from "@/domains/writer/auth";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: { default: siteConfig.name, template: "%s | unfold" },
  description: siteConfig.description,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" className="min-h-full bg-paper text-ink">
      <body className="flex min-h-dvh flex-col font-sans">
        <JournalShell writing={configured} rainPreview={<DevelopmentScene />}>
          {children}
        </JournalShell>
      </body>
    </html>
  );
}
