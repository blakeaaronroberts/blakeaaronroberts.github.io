// The page frame: --ui-top is the navbar's measured height, which the toys' fixed roots sit below (tools/shared/src/frame.js).
import("../../tools/shared/src/frame.js").then(({ startFrame }) => startFrame()).catch(() => {});   // without it the roots keep the compact navbar's height
if (window.parent !== window && new URLSearchParams(location.search).get("embed") === "1") {
  document.documentElement.classList.add("toy-embedded");
  window.addEventListener("storage", event => {
    if (event.key !== "quarto-color-scheme" || !["default", "alternate"].includes(event.newValue)) return;
    const dark = event.newValue === "alternate";
    document.querySelectorAll("link.quarto-color-scheme.quarto-color-alternate").forEach(sheet => {
      sheet.rel = dark ? "stylesheet" : "disabled-stylesheet";
    });
    document.body.classList.toggle("quarto-dark", dark);
    document.body.classList.toggle("quarto-light", !dark);
    window.dispatchEvent(new Event("resize"));
  });
}
