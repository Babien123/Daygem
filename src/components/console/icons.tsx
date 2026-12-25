/** Console icons: 24x24, mostly filled, so they read on art and glass. */
const paths = {
  home: <path d="M4 11.2 12 4l8 7.2V19a1.5 1.5 0 0 1-1.5 1.5H15V15H9v5.5H5.5A1.5 1.5 0 0 1 4 19z" />,
  games: (
    <>
      <rect x="3.5" y="3.5" width="7.2" height="9.5" rx="2" />
      <rect x="13.3" y="3.5" width="7.2" height="5.5" rx="2" />
      <rect x="3.5" y="15.5" width="7.2" height="5" rx="2" />
      <rect x="13.3" y="11.5" width="7.2" height="9" rx="2" />
    </>
  ),
  you: (
    <>
      <circle cx="12" cy="8.3" r="4.2" />
      <path d="M4 20.5c.6-4 3.9-6 8-6s7.4 2 8 6z" />
    </>
  ),
  play: <path d="M7 4.5v15l13-7.5z" />,
  flame: <path d="M12 2.5c.6 3.6-3.9 5.4-3.9 10a3.9 3.9 0 0 0 1.7 3.200c-.3-2 .7-3.3 2-4.3.2 2 2.3 2.6 2.3 5a3 3 0 0 1-.6 1.800A5.6 5.6 0 0 0 17.6 13c0-4.6-4.4-6.2-5.6-10.500z" />,
  back: <path d="M14.5 5 8 12l6.5 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />,
  chev: <path d="M9.5 5 16 12l-6.5 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />,
  share: <path d="M12 15V4m0 0L7.8 8.200M12 4l4.2 4.200M5 13v5.500A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.500V13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="m16 16 4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.500L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />,
  star: <path d="m12 3.2 2.7 5.6 6.1.8-4.5 4.2 1.2 6-5.5-3-5.5 3 1.2-6-4.5-4.2 6.1-.8z" />,
  again: <path d="M5 12a7 7 0 1 1 2.3 5.200M5 12V7m0 5h5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />,
  up: <path d="M12 19V6m0 0-5.5 5.500M12 6l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />,
  dice: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <circle cx="15.5" cy="15.5" r="1.5" />
      <circle cx="15.5" cy="8.5" r="1.5" />
      <circle cx="8.5" cy="15.5" r="1.5" />
    </>
  ),
} as const;

export type CIconName = keyof typeof paths;

export function CIcon({ name, size = 24, className }: { name: CIconName; size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      {paths[name]}
    </svg>
  );
}
