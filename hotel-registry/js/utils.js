/**
 * utils.js
 * Small, dependency-free helper functions shared across the app.
 */

/** Debounce a function so it only runs after `delay` ms of silence. */
function debounce(fn, delay = 250) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

/** Escape text before injecting into innerHTML, to avoid HTML injection from API text. */
function escapeHtml(str) {
  if (str == null) return "";
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** Format a numeric/string price as Indian rupees, e.g. 8531.24 -> "₹8,531". */
function formatPrice(value) {
  const num = Math.round(Number(value) || 0);
  return "\u20B9" + num.toLocaleString("en-IN");
}

/** Format a hotel id as a padded "entry number", e.g. 7 -> "ENTRY NO. 0007". */
function formatEntryNo(id) {
  return "ENTRY NO. " + String(id).padStart(4, "0");
}

/** Clamp a number between min and max. */
function clamp(n, min, max) {
  return Math.min(Math.max(n, min), max);
}
