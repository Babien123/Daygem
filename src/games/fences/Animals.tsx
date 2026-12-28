/** Who lives in a claimed plot: sheep in yours, pigs in the computer's. Drawn round (0, 0), about 50 wide, standing on y = 22. */
export function Sheep() {
  return (
    <g>
      <path d="M-9 12v9M-1 13v9M8 13v9M15 11v9" stroke="#8a5148" strokeWidth="5" strokeLinecap="round" fill="none" />
      <g fill="#c9d3f2">
        <circle cx="-10" cy="7" r="9" />
        <circle cx="1" cy="9" r="10" />
        <circle cx="12" cy="8" r="9.5" />
        <circle cx="19" cy="2" r="7.5" />
      </g>
      <g fill="#fff">
        <circle cx="-9" cy="0" r="10" />
        <circle cx="-3" cy="-8" r="9" />
        <circle cx="8" cy="-9" r="9.5" />
        <circle cx="17" cy="-3" r="8" />
        <circle cx="4" cy="3" r="11" />
      </g>
      <path d="M-26-8c-4-1-6 1-5 3s4 3 7 1zM-9-9c4-2 7 0 6 2s-4 3-7 2z" fill="#c98d78" />
      <path d="M-25-6c0-7 4-10 8.5-10S-8-13-8-6c0 8-3 15-8.5 15S-25 2-25-6z" fill="#e8b397" />
      <path d="M-24-9c0-6 3-9 7.5-9S-9-15-9-9c-3 2-12 2-15 0z" fill="#fff" />
      <circle cx="-20.5" cy="-3" r="2" fill="#4a2350" />
      <circle cx="-12.5" cy="-3" r="2" fill="#4a2350" />
      <path d="M-18.5 4q2 1.6 4 0" stroke="#a85f56" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </g>
  );
}

export function Pig() {
  return (
    <g>
      <path d="M-8 12v9M0 14v8M10 14v8M16 11v9" stroke="#d8488a" strokeWidth="6" strokeLinecap="round" fill="none" />
      <path d="M23 0c5-1 6-7 2-8s-4 5 0 5 5-3 5-5" stroke="#ff8fc0" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <ellipse cx="5" cy="4" rx="20" ry="14" fill="#f27bb0" />
      <ellipse cx="4" cy="1" rx="19" ry="12" fill="#ffaacf" />
      <path d="M-24-9l-1-9 9 4zM-6-14l6-5 1 10z" fill="#f27bb0" />
      <circle cx="-13" cy="-3" r="13" fill="#ffbbd9" />
      <ellipse cx="-16" cy="2" rx="7" ry="5" fill="#ff8abb" />
      <circle cx="-18.5" cy="2" r="1.5" fill="#a52a68" />
      <circle cx="-13.5" cy="2" r="1.5" fill="#a52a68" />
      <circle cx="-19.5" cy="-6" r="2" fill="#4a1a48" />
      <circle cx="-9.5" cy="-6" r="2" fill="#4a1a48" />
    </g>
  );
}
