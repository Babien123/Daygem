import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { MobileTabBar } from "@/components/layout/MobileTabBar";
import { PagePager } from "@/components/swipe/PagePager";
import { Ambient } from "@/components/console/Ambient";
import { AppSetup } from "@/components/app/AppSetup";
import { NewYear } from "@/components/app/NewYear";
import { AchievementToaster } from "@/components/platform/AchievementToaster";
import { SITE } from "@/platform/config";
import { STILL_SCRIPT } from "@/platform/still-script";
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
  themeColor: "#07080c",
  // The site is dark by design. Saying so in a meta tag stops phone browsers that
  // "force dark" pages (Samsung Internet, Chrome's auto dark theme, in-app tabs)
  // from darkening it a second time, which crushed every colour towards black.
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  // Never zoom out past the page's own width. Zooming in stays free (no maximumScale).
  minimumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: STILL_SCRIPT }} />
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <Ambient />
        <div className="shell">
          <Header />
          <main id="main" tabIndex={-1}>
            {children}
          </main>
          <PagePager />
          <Footer />
        </div>
        <MobileTabBar />
        <AchievementToaster />
        <AppSetup />
        <NewYear />
      </body>
    </html>
  );
}
