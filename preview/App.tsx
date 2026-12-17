import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { MobileTabBar } from "@/components/layout/MobileTabBar";
import { AchievementToaster } from "@/components/platform/AchievementToaster";
import { GameRunner } from "@/components/platform/GameRunner";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { LIVE_GAMES } from "@/games/registry";
import HomePage from "@/app/page";
import DailyPage from "@/app/daily/page";
import ProfilePage from "@/app/profile/page";
import { CategoryView } from "@/views/CategoryView";
import { ExploreView } from "@/views/ExploreView";
import { LeaderboardsView } from "@/views/LeaderboardsView";
import { LeaguesView } from "@/views/LeaguesView";
import { ArchiveView } from "@/views/ArchiveView";
import { ReportView } from "@/views/ReportView";
import { useFullPath } from "./shims/navigation";
import "@/design/globals.css";

function Route({ full }: { full: string }) {
  const [path = "/", query = ""] = full.split("?");
  const q = new URLSearchParams(query);
  if (path === "/") return <HomePage />;
  if (path === "/daily") return <DailyPage />;
  if (path === "/explore") return <ExploreView category={q.get("category") ?? undefined} />;
  const cat = path.match(/^\/categories\/(.+)$/);
  if (cat) return <CategoryView id={cat[1]!} />;
  if (path === "/leaderboards") return <LeaderboardsView board={q.get("board") ?? undefined} />;
  if (path === "/leagues") return <LeaguesView key={full} tab={q.get("tab") ?? undefined} />;
  if (path === "/profile") return <ProfilePage />;
  if (path === "/archive")
    return (
      <div className="page">
        <ArchiveView />
      </div>
    );
  if (path === "/report") {
    const w = Number(q.get("week"));
    return (
      <div className="page">
        <ReportView key={full} week={Number.isInteger(w) && w > 0 ? w : undefined} />
      </div>
    );
  }
  const play = path.match(/^\/play\/(.+)$/);
  if (play && LIVE_GAMES.some((g) => g.id === play[1])) {
    const m = q.get("mode");
    const mode = m === "daily" ? "daily" : m === "ghost" ? "ghost" : "practice";
    const p = Number(q.get("puzzle"));
    return (
      <div className="page">
        <GameRunner key={full} gameId={play[1]!} mode={mode} puzzle={Number.isInteger(p) ? p : undefined} />
      </div>
    );
  }
  return (
    <div className="page">
      <EmptyState title="Nothing here" body="This page does not exist, or the game is still in development." action={<Button href="/">Back home</Button>} />
    </div>
  );
}

function App() {
  const full = useFullPath();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [full]);
  return (
    <>
      {/* Hash routing: the skip link focuses <main> itself instead of changing the hash. */}
      <a
        href="#main"
        className="skip-link"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
      >
        Skip to content
      </a>
      <Header />
      <main id="main" tabIndex={-1}>
        <Route full={full} />
      </main>
      <Footer />
      <MobileTabBar />
      <AchievementToaster />
    </>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
