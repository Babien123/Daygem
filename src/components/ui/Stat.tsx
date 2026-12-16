import s from "./Stat.module.css";

export function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className={s.stat}>
      <div className="eyebrow">{label}</div>
      <div className={`${s.value} num`}>{value}</div>
      {hint && <div className={s.hint}>{hint}</div>}
    </div>
  );
}
