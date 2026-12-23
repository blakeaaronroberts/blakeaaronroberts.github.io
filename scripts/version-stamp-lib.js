// Site version label: "3f2a9c1 · 12-23". Pure helpers; scripts/version-stamp.js applies them to _site.
export const PLACEHOLDER = "__SITE_VERSION__";
export function formatStamp(hash, date) {
  if (!/^[0-9a-f]{7,40}$/i.test(hash ?? "") || !/^\d{2}-\d{2}$/.test(date ?? "")) return "dev";
  return `${hash.slice(0, 7)} · ${date}`;
}
// The navbar item is plain text (Quarto escapes markup in navbar text), so tag its menu-text span here.
export function stampHtml(html, stamp) {
  return html.split(`<span class="menu-text">${PLACEHOLDER}</span>`).join(`<span class="menu-text site-version">${stamp}</span>`)
    .split(PLACEHOLDER).join(stamp);
}
