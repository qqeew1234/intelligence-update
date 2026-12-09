/**
 * Shared theme constants. The hex values mirror the `--canvas` semantic
 * tokens in globals.css (light indigo-dusk-50 `#f5f5ff`, dark tinted canvas
 * `#131322`) because the `<meta name="theme-color">` and the pre-paint init
 * script in layout.tsx cannot read CSS variables. Keep the three places in
 * sync via this module.
 */
export const THEME_STORAGE_KEY = "intelligence-update:theme";
export const THEME_COLOR_LIGHT = "#f5f5ff";
export const THEME_COLOR_DARK = "#131322";
