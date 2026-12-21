/** Card art: the rail tree, two switches and three bins, gems rolling down. */
export function JunctionCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <g fill="none" stroke="#1f1f26" strokeWidth="7" strokeLinecap="round">
        <path d="M78 0 V28 C78 38 50 36 50 48 V82" />
        <path d="M78 28 C78 38 98 36 98 46 V50 C98 58 86 56 86 66 V82 M98 50 C98 58 112 56 112 66 V82" />
      </g>
      <g fill="none" stroke="#8b7cf6" strokeWidth="2" strokeLinecap="round">
        <path d="M78 0 V28 C78 38 98 36 98 46 V50 C98 58 112 56 112 66 V82" />
      </g>
      <g fill="none" stroke="#34343d" strokeWidth="2" strokeLinecap="round">
        <path d="M78 28 C78 38 50 36 50 48 V82 M98 50 C98 58 86 56 86 66 V82" />
      </g>
      <rect x="40" y="82" width="20" height="12" rx="3" fill="#15151a" stroke="#3ee6c1" strokeOpacity="0.7" />
      <rect x="76" y="82" width="20" height="12" rx="3" fill="#15151a" stroke="#ffc24d" strokeOpacity="0.7" />
      <rect x="102" y="82" width="20" height="12" rx="3" fill="#15151a" stroke="#ff6b8a" strokeOpacity="0.7" />
      <circle cx="78" cy="28" r="7" fill="#1c1a2a" stroke="#4a4370" />
      <circle cx="98" cy="50" r="7" fill="#1c1a2a" stroke="#4a4370" />
      <path d="M78 28 l3 4 M98 50 l3 4" stroke="#e9e4ff" strokeWidth="2" strokeLinecap="round" />
      <polygon points="104,62 110,72 98,72" fill="#ff6b8a" />
      <polygon points="78,8 82,12 78,16 74,12" fill="#ffc24d" />
      <circle cx="50" cy="63" r="4" fill="#3ee6c1" />
    </svg>
  );
}
