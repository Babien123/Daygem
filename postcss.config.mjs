import kitWeight from "./scripts/kit-weight.mjs";
import letGo from "./scripts/let-go.mjs";

/* Only the games' own style files are touched. Each script says at its top what it does, and why. */
const config = { plugins: [letGo(), kitWeight()] };

export default config;
