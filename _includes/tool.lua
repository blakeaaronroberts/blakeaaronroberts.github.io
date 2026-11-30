-- {{< tool <id> >}}: the curated embed embeds/<id>/ as an iframe, with the manifest's title and starting height.
-- assets/js/embed-resize.js then follows the height the tool asks for. An unknown id stops the render.
local scripted = {}

local function escape(s)
  return (s:gsub("&", "&amp;"):gsub("<", "&lt;"):gsub(">", "&gt;"):gsub('"', "&quot;"))
end

return {
  ["tool"] = function(args)
    local id = args[1] and pandoc.utils.stringify(args[1]) or ""
    if not id:match("^[%w][%w-]*$") then error("tool shortcode: give the id of a folder in embeds/") end
    local root = os.getenv("QUARTO_PROJECT_DIR") or "."
    local file = io.open(root .. "/embeds/" .. id .. "/embed.json", "r")
    if not file then error("tool shortcode: there is no embeds/" .. id .. "/embed.json") end
    local manifest = quarto.json.decode(file:read("a"))
    file:close()
    if not quarto.doc.is_format("html") then return pandoc.Para({ pandoc.Str(manifest.title) }) end
    local page = quarto.doc.input_file
    if not scripted[page] then
      scripted[page] = true
      quarto.doc.include_text("after-body", '<script src="/assets/js/embed-resize.js" defer></script>')
    end
    local height = math.floor(tonumber(manifest.height) or 640)
    return pandoc.RawBlock("html", string.format(
      '<iframe src="/embeds/%s/" title="%s" data-tool-embed loading="lazy" style="width:100%%;height:%dpx;border:0"></iframe>',
      id, escape(manifest.title), height))
  end,
}
