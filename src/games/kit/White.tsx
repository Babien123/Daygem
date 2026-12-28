/**
 * A piece of real white: an eye, a glint, the hot middle of a lamp. Shape it with a class (clip-path, mask).
 * Phones that force dark pages repaint small white boxes, small white pictures too, but never a flat fill in an SVG.
 */
export function White({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg className={className} style={style} aria-hidden focusable="false">
      <rect width="100%" height="100%" fill="#fff" />
    </svg>
  );
}
