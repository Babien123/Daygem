import type { Metadata } from "next";
import { LeagueLight } from "@/components/console/YouTabs";
import { canonical } from "@/platform/seo";
import Link from "next/link";
import { SITE } from "@/platform/config";
import s from "./privacy.module.css";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Daygem saves about you, why, and how to download or delete it.",
  ...canonical("/privacy"),
};

export default function PrivacyPage() {
  return (
    <div className="page you">
      <LeagueLight />
      <article className={s.doc}>
        <div className="eyebrow">Your data</div>
        <h1 className={s.title}>Privacy</h1>
        <p className={s.lead}>Short version: we keep what we need to run the daily games and leaderboards, nothing is sold, and you can download or delete it any time.</p>

        <h2>What we store</h2>
        <ul>
          <li>
            <b>A guest account</b>, made the first time you open a game or a leaderboard: a random id kept in a cookie, so your results count on the leaderboards.
          </li>
          <li>
            <b>Your plays</b>: game, day, score, how long it took, and how each round went. Your best score in each game shows on its public leaderboard, under the name you picked or a random &ldquo;Player&rdquo; name.
          </li>
          <li>
            <b>The name you pick</b>, if you pick one. Everyone can see it on the leaderboards.
          </li>
          <li>
            <b>Your time zone offset</b>, so &quot;today&quot; matches your clock.
          </li>
          <li>
            <b>If you turn on the daily reminder</b>: the address your browser gives us for sending it, your time zone and the time you picked. Turning it off deletes them.
          </li>
          <li>
            <b>If you save your progress</b>: your email address, or your Google account&apos;s email and name. We never post anything on your behalf.
          </li>
          <li>
            <b>Visitor counts</b>: which pages and games are opened, on a phone or a computer, and which site or app the visit came from. This isn&apos;t linked to your
            account and sets no cookie. To count you once, we turn your IP address and browser type into a random-looking code that changes every day; the address itself is
            not saved. Counts are deleted after a year.
          </li>
          <li>
            <b>On your device</b> (local storage): your results, settings, friends and private leagues. This never leaves your device, except your name and your plays as
            described above.
          </li>
        </ul>

        <h2>What we don&apos;t do</h2>
        <ul>
          <li>No ads or ad tracking right now, and we don&apos;t sell or share your data.</li>
          <li>No account is needed to play. Saving with email or Google is optional and only for people aged 13 or older.</li>
        </ul>

        <h2>Who handles it</h2>
        <p>
          The site runs on Vercel, the database on Neon (both in the EU or US), and sign-in emails are sent with Resend. Daily reminders travel, encrypted, through your browser maker&apos;s own push service (Google, Apple, Mozilla or Microsoft). They process data only to run the service.
        </p>

        <h2>How long</h2>
        <p>Until you delete it. Guest accounts that haven&apos;t played for a long time may be removed.</p>

        <h2>Your rights</h2>
        <p>
          On your <Link href="/profile">profile</Link> you can <b>download</b> everything stored about you, and <b>delete</b> it all for good. You can also ask us to correct
          something
          {SITE.contactEmail ? (
            <>
              {" "}
              by writing to <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>
            </>
          ) : null}
          . If you think we handle your data wrongly, you can complain to your data protection authority (in Sweden: IMY).
        </p>

        <p className={s.small}>Last updated December 2026.</p>
      </article>
    </div>
  );
}
