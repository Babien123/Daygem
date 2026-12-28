import kitWeight from "./scripts/kit-weight.mjs";

/* Only the shared style files of the games are touched; scripts/kit-weight.mjs says why. */
const config = { plugins: [kitWeight()] };

export default config;
