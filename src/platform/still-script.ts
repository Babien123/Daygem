/** Where "Moving covers" is saved ("still" or "move"). See motion.ts. */
export const COVERS_KEY = "daygem:covers";

/** Runs before the first paint (layout.tsx), so a cover never starts moving only to stop. */
export const STILL_SCRIPT = `try{if(localStorage.getItem("${COVERS_KEY}")==="still")document.documentElement.dataset.still=""}catch(e){}`;
