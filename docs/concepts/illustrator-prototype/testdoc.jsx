// The test document: 1,000 paths on 2 artboards, made-up content. Never saved.
(function () {
  var d = app.documents.add(DocumentColorSpace.CMYK, 1200, 800), i, c, p;
  d.artboards.add([1300, 800, 1900, 400]);
  for (i = 0; i < 1000; i++) {
    p = d.pathItems.rectangle(790 - Math.floor(i / 40) * 30, 10 + (i % 40) * 29, 14 + i % 9, 12 + i % 7);
    c = new CMYKColor(); c.cyan = i % 100; c.magenta = 40; c.yellow = 100 - i % 100; c.black = 0;
    p.fillColor = c; p.stroked = true; p.strokeWidth = 1; p.name = "p" + i;
  }
  return d.name + " " + d.pathItems.length;
})();
