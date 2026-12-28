import { useId } from "react";

/**
 * The sun and the moon from the covers, 48 x 48. For "day" and "night" on a button or in the sky. Light parts are flat
 * fills shaded with a darker gradient on top: phones with a forced dark theme turn light gradients black.
 */
export function Sun({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor="#ffcf3c" />
          <stop offset="1" stopColor="#ff9a16" />
        </linearGradient>
      </defs>
      {Array.from({ length: 10 }, (_, i) => (
        <path key={i} d="M24 1.5L28 10.5H20Z" fill="#ffc22e" stroke="#ffc22e" strokeWidth="2" strokeLinejoin="round" transform={`rotate(${i * 36} 24 24)`} />
      ))}
      <circle cx="24" cy="25.2" r="12.4" fill="#d9700a" />
      <circle cx="24" cy="24" r="12.4" fill={`url(#${id})`} />
      <path d="M15.4 20.6a9.6 9.6 0 0 1 9.4-6" fill="none" stroke="#fff6cc" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function Moon({ className, stars = true }: { className?: string; stars?: boolean }) {
  const id = useId();
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#ffc860" stopOpacity="0" />
          <stop offset="1" stopColor="#ffc860" stopOpacity="0.85" />
        </linearGradient>
      </defs>
      <path d="M39 32.6A17 17 0 1 1 22.6 8.4 13.6 13.6 0 0 0 39 32.6Z" fill="#a878e8" transform="translate(0 1.8)" />
      <path d="M39 32.6A17 17 0 1 1 22.6 8.4 13.6 13.6 0 0 0 39 32.6Z" fill="#fff6d6" />
      <path d="M39 32.6A17 17 0 1 1 22.6 8.4 13.6 13.6 0 0 0 39 32.6Z" fill={`url(#${id})`} />
      {stars && (
        <>
          <path d="M35 6l1.9 5.1L42 13l-5.1 1.9L35 20l-1.9-5.1L28 13l5.1-1.9Z" fill="#fff" />
          <path d="M42.5 21l1 2.8 2.8 1-2.8 1-1 2.8-1-2.8-2.8-1 2.8-1Z" fill="#fff" />
        </>
      )}
    </svg>
  );
}
