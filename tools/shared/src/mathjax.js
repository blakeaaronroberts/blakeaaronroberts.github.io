// The site's pinned MathJax 4 bundles, written once. Every page and tool that loads MathJax itself reads these.
// _quarto.yml (html-math-method.url) and scripts/third-party.json (the hashes scripts/sri.js applies after render) are
// configuration files and cannot import this module; test/mathjax.test.js fails if they stop agreeing with it.
//
// Both builds are @mathjax/mathjax-stix2-font (STIX Two Math, VISION.md section 7). To update: change VERSION and the hashes here,
// then _quarto.yml and scripts/third-party.json (`quarto run scripts/sri.js --hash <url>` prints a hash), then run the tests.

export const VERSION = "4.1.3";
const base = `https://cdn.jsdelivr.net/npm/@mathjax/mathjax-stix2-font@${VERSION}/`;

export const MATHJAX = {
  version: VERSION,
  /** The build the site's pages use (HTML output; equations are text in the page). */
  chtml: { url: `${base}tex-mml-chtml-mathjax-stix2.js`, sri: "sha384-CJjhmfvJA5XRHyZl+TpLl4s4BjLmd4GJzhwHAYQyq+Zu+728ElSiWdPtmhSuPG60" },
  /** The build the Schematic Editor uses (SVG output, so a label can be drawn on the canvas). */
  svg: { url: `${base}tex-mml-svg-mathjax-stix2.js`, sri: "sha384-SDJNc0t8y/svPTVN2QVIBB/4Lwf5LY6VL7XUiaNHRfEzRuZZVKpX4jwEelYA6JDK" },
};
