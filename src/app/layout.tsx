import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { MobileTabBar } from "@/components/layout/MobileTabBar";
import { Sidebar } from "@/components/layout/Sidebar";
import { LIVE_GAMES } from "@/games/registry";
import { AppSetup } from "@/components/app/AppSetup";
import { AchievementToaster } from "@/components/platform/AchievementToaster";
import { SITE } from "@/platform/config";
import "@/design/globals.css";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", display: "swap" });
const sans = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });

export const metadata: Metadata = {
  title: { default: `${SITE.name}: Free Daily Games and Brain Teasers`, template: `%s · ${SITE.name}` },
  description: SITE.searchDescription,
  ...(SITE.publicUrl ? { metadataBase: new URL(SITE.publicUrl) } : {}),
  openGraph: { siteName: SITE.name, type: "website" },
};

export const viewport: Viewport = {
  themeColor: "#09090b",
  // The site is dark by design. Saying so in a meta tag stops phone browsers that
  // "force dark" pages (Samsung Internet, Chrome's auto dark theme, in-app tabs)
  // from darkening it a second time, which crushed every colour towards black.
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const counts: Record<string, number> = {};
  for (const g of LIVE_GAMES) counts[g.category] = (counts[g.category] ?? 0) + 1;
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <div className="shell">
          <Sidebar counts={counts} />
          <div className="shell-col">
            <Header />
            <main id="main" tabIndex={-1}>
              {children}
            </main>
            <Footer />
          </div>
        </div>
        <MobileTabBar />
        <AchievementToaster />
        <AppSetup />
      </body>
    </html>
  );
}
