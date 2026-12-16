/* Scholarly Prompt Lab — Research Companion: redaction before a record leaves the extension.
   Suggestions are only suggestions: nothing is redacted until the researcher accepts a term. The session keeps the
   original text; an export or transfer carries the redacted text and says which kinds of terms were redacted. */
(function (root) {
  "use strict";
  var PATTERNS = [
    { kind: "email", label: "Email address", re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g },
    { kind: "phone", label: "Telephone number", re: /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?)?\d{3,4}[\s.-]\d{3,4}(?:[\s.-]\d{2,4})?/g },
    { kind: "number", label: "Long identifying number", re: /\b\d{9,}\b/g },
    { kind: "link-token", label: "Link carrying a token or key", re: /https?:\/\/[^\s)]+[?&](?:token|key|sig|signature|auth|session|code)=[^\s)&]+/gi },
    // anyone holding a shared conversation link can open the conversation
    { kind: "shared-link", label: "Shared conversation link", re: /https?:\/\/[^\s)\]>"]+?\/(?:share|s)\/[A-Za-z0-9_-]+/gi }
  ];
  function suggest(texts) {
    var seen = {}, out = [];
    (texts || []).forEach(function (t) {
      PATTERNS.forEach(function (p) {
        String(t || "").replace(p.re, function (m) {
          m = m.trim();
          if (m.length < 5 || seen[m]) return m;
          seen[m] = 1; out.push({ text: m, kind: p.kind, label: p.label });
          return m;
        });
      });
    });
    return out;
  }
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  // terms: [{ text, reason }]; each occurrence becomes [redacted: reason]
  function apply(text, terms) {
    var out = String(text || "");
    (terms || []).slice().sort(function (a, b) { return b.text.length - a.text.length; }).forEach(function (t) {
      if (!t || !t.text) return;
      out = out.replace(new RegExp(esc(t.text), "g"), "[redacted: " + (t.reason || "redacted") + "]");
    });
    return out;
  }
  root.SPLC = root.SPLC || {};
  root.SPLC.redact = { suggest: suggest, apply: apply, PATTERNS: PATTERNS };
})(typeof self !== "undefined" ? self : globalThis);
