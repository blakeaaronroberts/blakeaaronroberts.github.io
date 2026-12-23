// Site version label: "3f2a9c1 · 12-23". Pure helpers; scripts/version-stamp.js applies them to _site.
export const PLACEHOLDER = "__SITE_VERSION__";
export function formatStamp(hash, date) {
  if (!/^[0-9a-f]{7,40}$/i.test(hash ?? "") || !/^\d{2}-\d{2}$/.test(date ?? "")) return "dev";
  return `${hash.slice(0, 7)} · ${date}`;
}
export const COMMIT_URL = "https://github.com/blakeaaronroberts/blakeaaronroberts.github.io/commit/";
// Stamp as HTML: a link to the commit, or plain "dev" when there is no hash.
export function stampLink(stamp) {
  const m = /^([0-9a-f]{7}) · /.exec(stamp);
  return m ? `<a href="${COMMIT_URL}${m[1]}">${stamp}</a>` : stamp;
}
// The navbar item is plain text (Quarto escapes markup in navbar text), so tag its menu-text span here.
export function stampHtml(html, stamp) {
  const v = stampLink(stamp);
  return html.split(`<span class="menu-text">${PLACEHOLDER}</span>`).join(`<span class="menu-text site-version">${v}</span>`)
    .split(PLACEHOLDER).join(v);
}
