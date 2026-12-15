/* Scholarly Prompt Lab: feature counts, only with the researcher's consent.
   The choice lives in the footer, under Privacy and data storage, and is off until the researcher turns it on. When it
   is on, finishing one of the features named in counter.js (for example exporting a methods report) sends that name,
   once per visit, through the Lab's GoatCounter site. Nothing else is sent: no text, question, source, project,
   identifier or cookie. Nothing is sent when the browser asks sites not to track it, offline, or from a local copy. */
(function () {
  "use strict";
  var KEY = "spl.ui.usageCounts";
  var on = function () { try { return localStorage.getItem(KEY) === "yes"; } catch (e) { return false; } };
  var sent = {};
  window.LAB_USAGE = function (name) {
    var C = window.LAB_COUNTER;
    if (!C || !on() || sent[name]) return;
    var u = C.eventUrl(name, { location: window.location, navigator: window.navigator, referrer: "", screen: null });
    if (!u) return;
    sent[name] = true;
    var im = new Image(); im.referrerPolicy = "no-referrer"; im.src = u;
  };
  var box = document.getElementById("usageCounts");
  if (!box) return;
  box.checked = on();
  box.addEventListener("change", function () { try { if (box.checked) localStorage.setItem(KEY, "yes"); else localStorage.removeItem(KEY); } catch (e) { /* the choice cannot be remembered: nothing is sent */ } });
})();
