/**
 * Shared theme constants. The hex values mirror the `--canvas` semantic
 * tokens in globals.css (light `#f8fafc`, dark `#0b1120`) because the
 * `<meta name="theme-color">` and the pre-paint init script in layout.tsx
 * cannot read CSS variables. Keep the three places in sync via this module.
 */
export const THEME_STORAGE_KEY = "intelligence-update:theme";
export const THEME_COLOR_LIGHT = "#f8fafc";
export const THEME_COLOR_DARK = "#0b1120";
