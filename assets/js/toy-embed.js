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
