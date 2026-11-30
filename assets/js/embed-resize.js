// Gives each embedded tool the height it asks for. A tool page in an iframe posts { type: "tool-size", tool, height }
// (tools/shared/src/embed.js); only the iframe that sent the message is resized, and only its height changes.
//   <iframe src="/embeds/<id>/" data-tool-embed ...></iframe><script src="/assets/js/embed-resize.js" defer></script>
addEventListener("message", (e) => {
  const m = e.data;
  if (!m || m.type !== "tool-size" || !Number.isFinite(m.height) || m.height <= 0) return;
  for (const frame of document.querySelectorAll("iframe[data-tool-embed]")) {
    if (frame.contentWindow === e.source) frame.style.height = `${Math.min(Math.ceil(m.height), 4000)}px`;
  }
});
