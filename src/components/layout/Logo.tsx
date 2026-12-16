import { SITE } from "@/platform/config";
import s from "./Logo.module.css";

/** The mark: a cut gem. The accent facet in the middle is "today". */
export const GEM = {
  outline: "M6.6 9.4 9.3 6.2h5.4l2.7 3.2L12 18.4Z",
  today: "M9.4 9.4h5.2L12 16.6Z",
  table: "M6.6 9.4h10.8",
} as const;

export function LogoMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className={s.mark}>
      <rect x="1" y="1" width="22" height="22" rx="7" fill="none" stroke="currentColor" strokeOpacity="0.22" />
      <path d={GEM.outline} fill="currentColor" stroke="currentColor" strokeWidth="0.8" strokeLinejoin="round" />
      <path d={GEM.table} stroke="var(--surface-0)" strokeWidth="0.7" />
      <path d={GEM.today} className={s.today} />
    </svg>
  );
}

export function Logo() {
  return (
    <span className={s.logo}>
      <LogoMark />
      <span className={s.word}>{SITE.name.toLowerCase()}</span>
    </span>
  );
}
