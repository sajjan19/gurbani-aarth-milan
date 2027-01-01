// How the site looks, as chosen by the reader and kept in their browser.
export const THEME_KEY = "gam-theme";
export const TEXT_SIZE_KEY = "gam-text-size";

export const THEMES = ["light", "dark", "auto"] as const;
export type Theme = (typeof THEMES)[number];

/** Multiplies the size of Gurbani and translations; menus stay as they are. */
export const TEXT_SIZES = ["1", "1.15", "1.3", "1.5", "1.75"];

// Runs in <head> before anything is drawn, so a dark page never flashes
// white first. Everything afterwards goes through SettingsMenu.
export const DISPLAY_SCRIPT = `try{var d=document.documentElement,t=localStorage.getItem("${THEME_KEY}"),s=localStorage.getItem("${TEXT_SIZE_KEY}");if(t==="dark"||t==="auto")d.dataset.theme=t;if(${JSON.stringify(
  TEXT_SIZES
)}.indexOf(s)>0)d.style.setProperty("--text-scale",s)}catch(e){}`;
