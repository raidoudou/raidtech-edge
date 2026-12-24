// Reads what the main view needs, in one call, as tab-separated lines (ExtendScript has no JSON object).
// %CAP% is replaced by probe.ps1: over it, only the count is given, so a huge selection stays cheap.
(function () {
  if (app.documents.length === 0) return "state\tno-document";
  var d = app.activeDocument, out = [], s = d.selection, i;
  out.push("doc\t" + d.name + "\t" + d.documentColorSpace + "\t" + d.artboards.length + "\t" + d.artboards.getActiveArtboardIndex() + "\t" + d.saved);
  if (!s || s.typename === "TextRange") return out.join("\n") + "\nstate\ttext-editing";
  out.push("count\t" + s.length);
  if (!s.length) return out.join("\n");
  var n = Math.min(s.length, %CAP%), b = null, fill = null, stroke = null, width = null, op = null;
  function same(a, v) { return a === null ? v : (a === v ? a : "mixed"); }
  function hex(c) {
    if (c.typename === "CMYKColor") return "cmyk " + Math.round(c.cyan) + " " + Math.round(c.magenta) + " " + Math.round(c.yellow) + " " + Math.round(c.black);
    if (c.typename === "RGBColor") return "rgb " + Math.round(c.red) + " " + Math.round(c.green) + " " + Math.round(c.blue);
    return c.typename;
  }
  for (i = 0; i < n; i++) {
    var o = s[i], g = o.geometricBounds;
    b = b ? [Math.min(b[0], g[0]), Math.max(b[1], g[1]), Math.max(b[2], g[2]), Math.min(b[3], g[3])] : g;
    op = same(op, o.opacity);
    if (o.typename === "PathItem") {
      fill = same(fill, o.filled ? hex(o.fillColor) : "none");
      stroke = same(stroke, o.stroked ? hex(o.strokeColor) : "none");
      width = same(width, o.stroked ? o.strokeWidth : 0);
    }
  }
  out.push("bounds\t" + b.join("\t") + "\nfill\t" + fill + "\nstroke\t" + stroke + "\nwidth\t" + width + "\nopacity\t" + op);
  return out.join("\n");
})();
