/** A thick gold star with a lit edge. All flat fills: phones that force dark pages turn light gradients black. */
export function GoldStar({ className }: { className?: string }) {
  const star = "M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.4-5.8-3-5.8 3 1.1-6.4L2.6 9.4l6.5-.9z";
  return (
    <svg viewBox="0 0 24 25" className={className} aria-hidden strokeLinejoin="round" strokeWidth="1.8">
      <path d={star} transform="translate(0 2)" fill="#a34a00" stroke="#a34a00" />
      <path d={star} fill="#ffb91f" stroke="#ffb91f" />
      <path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6L12 11.6z" fill="#ffd95a" />
      <path d="M12 2.6L9.1 8.5l-6.5.9 4.7 4.6L12 11.6z" fill="#fff0b4" />
    </svg>
  );
}
