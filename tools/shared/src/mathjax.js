// The site's pinned MathJax 4, served by this site (F26m), written once. Every page and tool that loads MathJax itself reads these.
// _quarto.yml (html-math-method.url), scripts/third-party.json (the hashes scripts/sri.js applies after render) and
// _includes/mathjax-config.html cannot import this module; test/shell.test.js fails if they stop agreeing with it.
//
// The files are in assets/vendor/mathjax@<version>/, byte-exact from npm: mathjax-stix2-font/ holds both builds of
// @mathjax/mathjax-stix2-font (STIX Two Math, VISION.md section 7) and the font files they fetch; sre/ is the speech worker and
// its rules, from the mathjax package. To update: replace that folder, change VERSION and the hashes here, then _quarto.yml,
// _includes/mathjax-config.html, scripts/third-party.json (`quarto run scripts/sri.js --hash <file>` prints a hash) and
// scripts/test/selfhost.test.js, then run the tests.
//
// Two folders go in every configuration (LOADER below). `fonts`: without it MathJax fetches its font files from jsDelivr, even
// when the build itself is local. `sre`: the builds look for the speech worker beside themselves, where the font package has
// none (404), and typesetting then never finishes. These files load without an integrity hash.
//
// The address starts at the site's root: a curated embed (embeds/README.md) shares the site's copy, 10 MB, rather than carrying its own.

export const VERSION = "4.1.3";
const root = `/assets/vendor/mathjax@${VERSION}`;
const base = `${root}/mathjax-stix2-font/`;
// Full addresses: the speech worker runs from a blob, where an address without a host cannot be resolved.
const full = (path) => new URL(path, import.meta.url).href;

/** The `loader` entry of every MathJax configuration. */
export const LOADER = { paths: { fonts: full(root), sre: full(`${root}/sre`) } };

export const MATHJAX = {
  version: VERSION,
  /** The build the site's pages use (HTML output; equations are text in the page). */
  chtml: { url: `${base}tex-mml-chtml-mathjax-stix2.js`, sri: "sha384-CJjhmfvJA5XRHyZl+TpLl4s4BjLmd4GJzhwHAYQyq+Zu+728ElSiWdPtmhSuPG60" },
  /** The build the Schematic Editor uses (SVG output, so a label can be drawn on the canvas). */
  svg: { url: `${base}tex-mml-svg-mathjax-stix2.js`, sri: "sha384-SDJNc0t8y/svPTVN2QVIBB/4Lwf5LY6VL7XUiaNHRfEzRuZZVKpX4jwEelYA6JDK" },
};
