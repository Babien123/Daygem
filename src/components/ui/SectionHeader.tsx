import Link from "next/link";
import s from "./SectionHeader.module.css";

export function SectionHeader({
  eyebrow,
  title,
  link,
}: {
  eyebrow?: string;
  title: string;
  link?: { href: string; label: string };
}) {
  return (
    <div className={s.row}>
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h2 className={s.title}>{title}</h2>
      </div>
      {link && (
        <Link href={link.href} className={s.link}>
          {link.label}
          <span aria-hidden>→</span>
        </Link>
      )}
    </div>
  );
}
