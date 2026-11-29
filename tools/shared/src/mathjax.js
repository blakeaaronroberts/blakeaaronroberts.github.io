// The site's pinned MathJax 4 bundles, written once. Every page and tool that loads MathJax itself reads these.
// _quarto.yml (html-math-method.url), scripts/third-party.json (the hashes scripts/sri.js applies after render),
// _includes/mathjax-config.html and the capture page of the Schematic Editor's tests cannot import this module;
// test/shell.test.js fails if they stop agreeing with it.
//
// Both builds are @mathjax/mathjax-stix2-font (STIX Two Math, VISION.md section 7). To update: change VERSION and the hashes here,
// then _quarto.yml, scripts/third-party.json (`quarto run scripts/sri.js --hash <url>` prints a hash),
// _includes/mathjax-config.html and test/fixtures/capture-mathjax.html, then run the tests.
//
// The speech worker: the font package's bundles look for MathJax's speech worker and its rule files in an sre/ folder beside
// themselves, which that package does not have (404). Typesetting then never finishes. They are in the mathjax package of the
// same version, so every configuration sets loader.paths.sre (LOADER below). These files load without an integrity hash.

export const VERSION = "4.1.3";
const base = `https://cdn.jsdelivr.net/npm/@mathjax/mathjax-stix2-font@${VERSION}/`;

/** The folder holding MathJax's speech worker (speech-worker.js) and, under mathmaps/, its speech and braille rules. */
const sre = `https://cdn.jsdelivr.net/npm/mathjax@${VERSION}/sre`;

/** The `loader` entry of every MathJax configuration. */
export const LOADER = { paths: { sre } };

export const MATHJAX = {
  version: VERSION,
  sre,
  /** The build the site's pages use (HTML output; equations are text in the page). */
  chtml: { url: `${base}tex-mml-chtml-mathjax-stix2.js`, sri: "sha384-CJjhmfvJA5XRHyZl+TpLl4s4BjLmd4GJzhwHAYQyq+Zu+728ElSiWdPtmhSuPG60" },
  /** The build the Schematic Editor uses (SVG output, so a label can be drawn on the canvas). */
  svg: { url: `${base}tex-mml-svg-mathjax-stix2.js`, sri: "sha384-SDJNc0t8y/svPTVN2QVIBB/4Lwf5LY6VL7XUiaNHRfEzRuZZVKpX4jwEelYA6JDK" },
};
