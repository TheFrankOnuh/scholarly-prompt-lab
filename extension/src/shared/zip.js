/* SPL Research Companion: conversations.json from an AI service's data export ZIP file, read in the browser
   (the same method as Scholarly Prompt Lab's conversations.js). Nothing is uploaded. */
(function (root) {
  "use strict";
  var MAX = 200 * 1024 * 1024;
  async function conversationsJson(file) {
    if (/\.json$/i.test(file.name || "")) return file.text();
    if (typeof DecompressionStream !== "function") throw new Error("This browser cannot open ZIP files. Unzip the export and choose conversations.json.");
    var buf = new Uint8Array(await file.arrayBuffer()), dv = new DataView(buf.buffer), eocd = -1;
    for (var i = buf.length - 22; i >= Math.max(0, buf.length - 70000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error("That is not a ZIP file the Companion can read.");
    var p = dv.getUint32(eocd + 16, true), n = dv.getUint16(eocd + 10, true);
    for (var k = 0; k < n; k++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      var method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), usize = dv.getUint32(p + 24, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      var name = new TextDecoder().decode(buf.subarray(p + 46, p + 46 + nl));
      p += 46 + nl + xl + cl;
      if (!/(^|\/)conversations\.json$/i.test(name)) continue;
      if (usize > MAX) throw new Error("conversations.json is too large to open in the browser (over 200 MB).");
      var lh = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true), data = buf.subarray(lh, lh + csize);
      if (method === 0) return new TextDecoder().decode(data);
      if (method !== 8) throw new Error("The ZIP file uses a compression method the Companion cannot read.");
      return await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
    }
    throw new Error("No conversations.json was found in the ZIP file.");
  }
  root.SPLC = root.SPLC || {};
  root.SPLC.zip = { conversationsJson: conversationsJson };
})(typeof self !== "undefined" ? self : globalThis);
