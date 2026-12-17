/* Scholarly Prompt Lab — Research Companion: the service worker.
   It keeps the sessions, adds what the researcher deliberately selects or pastes, imports the conversations they choose
   from an AI service's official data export, shows when a session is open for additions,
   and hands an approved record to Scholarly Prompt Lab when the researcher asks it to. It never reads a web page on its
   own, never sends anything to a server, and keeps no record of browsing. */
importScripts("shared/session.js", "shared/redact.js", "shared/record.js", "shared/db.js", "shared/repair.js");
const S = self.SPLC.session, R = self.SPLC.record, X = self.SPLC.redact, DB = self.SPLC.db;
const VERSION = chrome.runtime.getManifest().version;
const SPL_URL = "https://thefrankonuh.github.io/scholarly-prompt-lab/";
// pages allowed to ask for an approved transfer: the published Lab, and a copy served on this computer for testing
const ALLOWED = [/^https:\/\/thefrankonuh\.github\.io$/, /^http:\/\/localhost(:\d+)?$/, /^http:\/\/127\.0\.0\.1(:\d+)?$/];
const TRANSFER_MINUTES = 10;

const now = () => new Date().toISOString();
const local = { get: (k) => chrome.storage.local.get(k), set: (o) => chrome.storage.local.set(o) };
async function active() { const { activeId } = await local.get("activeId"); return activeId ? DB.get(activeId) : null; }
async function save(s) { s.updatedAt = now(); await DB.put(s); await badge(); notify(); return s; }
function notify() { chrome.runtime.sendMessage({ type: "changed" }).catch(() => { /* the side panel is closed */ }); }

// The indicator: OPEN while a session accepts what the researcher adds, a pause sign while paused. (Internally an open
// session has the status "recording"; the Companion never records anything by itself.)
async function badge() {
  const s = await active();
  const text = s && s.status === "recording" ? "OPEN" : s && s.status === "paused" ? "II" : "";
  await chrome.action.setBadgeText({ text });
  await chrome.action.setBadgeBackgroundColor({ color: s && s.status === "recording" ? "#17434d" : "#56626a" });
  await chrome.action.setTitle({ title: text === "OPEN" ? "SPL Research Companion: session open, “" + (s.conversation.title || "untitled session") + "”. You add each turn." : text ? "SPL Research Companion: session paused" : "Open the SPL Research Companion" });
}

chrome.runtime.onInstalled.addListener(async (d) => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: "splc", title: "SPL Research Companion", contexts: ["selection"] });
    chrome.contextMenus.create({ id: "splc-prompt", parentId: "splc", title: "Add selection to my session as my prompt", contexts: ["selection"] });
    chrome.contextMenus.create({ id: "splc-ai", parentId: "splc", title: "Add selection to my session as the AI's response", contexts: ["selection"] });
  });
  await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  if (d.reason === "install") chrome.tabs.create({ url: chrome.runtime.getURL("welcome.html") });
  await badge();
});

// After a browser restart, an open session is paused and the interruption noted: a session never reopens
// without the researcher choosing to. chrome.storage.session is emptied when the browser closes, so a missing
// marker means a restart (the service worker itself may stop and start many times within one browser session).
async function checkRestart() {
  const { alive } = await chrome.storage.session.get("alive");
  if (alive) return;
  await chrome.storage.session.set({ alive: true });
  const s = await active();
  if (s && s.status === "recording") { S.interruption(s, "The browser was closed or restarted while the session was open."); S.pause(s); await save(s); }
  await badge();
}
chrome.runtime.onStartup.addListener(checkRestart);
// the panel can show another session; the toolbar follows it
chrome.storage.onChanged.addListener((ch, area) => { if (area === "local" && ch.activeId) badge(); });
checkRestart();

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== "splc-prompt" && info.menuItemId !== "splc-ai") return;
  // opening the side panel must happen in the same user gesture
  if (tab && tab.windowId !== undefined) chrome.sidePanel.open({ windowId: tab.windowId }).catch(() => {});
  const role = info.menuItemId === "splc-ai" ? "ai" : "researcher";
  const web = (u) => (/^https?:/i.test(u || "") ? u : "");
  const item = { role, text: info.selectionText || "", url: web(tab && tab.url) || web(info.pageUrl), pageTitle: (tab && tab.title) || "", via: "selection" };
  const { consent } = await local.get("consent");
  const s = await active();
  if (!consent || !s || s.status !== "recording") { await local.set({ pending: Object.assign(item, { at: now() }) }); notify(); return; }
  const r = S.addManual(s, item);
  if (r.ok) await save(s); else { await local.set({ lastNotice: r.reason === "duplicate" ? "Already recorded as " + r.turnId + "." : "Not added." }); notify(); }
});

/* ---------- the side panel's requests ---------- */
const handlers = {
  async state() {
    const [sessions, st] = await Promise.all([DB.all(), local.get(["activeId", "consent", "pending", "lastNotice"])]);
    return { version: VERSION, consent: !!st.consent, activeId: st.activeId || "", pending: st.pending || null, notice: st.lastNotice || "",
      sessions: sessions.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map((s) => ({ id: s.id, sessionId: s.sessionId, title: s.conversation.title, status: s.status, updatedAt: s.updatedAt, counts: S.counts(s), purpose: s.purpose, source: s.source && (s.source.kind === "provider_export" || s.source.kind === "pasted_conversation") ? "export" : "", reviewed: !!s.reviewed })) };
  },
  async consent({ value }) { await local.set({ consent: !!value }); return true; },
  async get({ id }) { return DB.get(id); },
  async start(o) {
    const { consent } = await local.get("consent");
    if (!consent) throw new Error("Read and accept how the Companion works first.");
    const cur = await active();
    if (cur && cur.status !== "stopped") { S.stop(cur); await DB.put(cur); }
    const s = S.create(Object.assign({ companionVersion: VERSION }, o));
    await DB.put(s); await local.set({ activeId: s.id, lastNotice: "" }); await badge(); notify();
    return s;
  },
  async control({ id, action }) {
    const s = await DB.get(id); if (!s) throw new Error("No such session.");
    if (action === "pause") S.pause(s); else if (action === "resume") { S.resume(s); await local.set({ activeId: s.id }); } else if (action === "stop") S.stop(s);
    return save(s);
  },
  async addPending({ id, accept }) {
    const { pending } = await local.get("pending");
    await chrome.storage.local.remove("pending");
    if (!accept || !pending) { notify(); return null; }
    const s = await DB.get(id); const r = S.addManual(s, pending);
    if (!r.ok) throw new Error(r.reason === "duplicate" ? "Already recorded as " + r.turnId + "." : "Not added: the session is " + r.reason + ".");
    return save(s);
  },
  async add({ id, item }) { const s = await DB.get(id); const r = S.addManual(s, item); if (!r.ok) throw new Error(r.reason === "duplicate" ? "Already recorded as " + r.turnId + "." : r.reason === "empty" ? "There is no text to add." : "Not added: the session is " + r.reason + "."); return save(s); },
  async addConversation({ id, turns, url, pageTitle }) {
    const s = await DB.get(id);
    if (!s || s.status !== "recording") throw new Error("Start or resume a session first.");
    const list = (Array.isArray(turns) ? turns : []).filter((t) => t && (t.role === "researcher" || t.role === "ai") && typeof t.text === "string").slice(0, 5000);
    if (!list.length) throw new Error("No turns were found in the pasted text.");
    const r = S.addConversation(s, list, { url: /^https?:/i.test(url || "") ? url : "", pageTitle });
    await save(s);
    return r;
  },
  // An entire conversation the researcher copied and pasted, confirmed once in the panel. The same paste is not
  // imported twice.
  async importPasted({ turns, meta, title, purpose, projectLabel, splProjectId, activityId, studentIdentifier }) {
    const { consent } = await local.get("consent");
    if (!consent) throw new Error("Read and accept how the Companion works first.");
    // turns with text, and the places of messages the source does not contain (kept as gaps, never filled in)
    const list = (Array.isArray(turns) ? turns : []).filter((t) => t && (t.role === "researcher" || t.role === "ai") && typeof t.text === "string" && (t.text.trim() || t.status === "missing" || t.status === "attachment-unprinted"));
    if (list.length > 20000) throw new Error("This conversation has " + list.length + " turns, more than the 20,000 one import can take. Nothing was imported. Split the source (for example print it in parts) and import each part.");
    if (!list.some((t) => t.text.trim())) throw new Error("No prompts or responses to import.");
    const fp = String(meta && meta.fingerprint || "");
    const twin = fp ? (await DB.all()).find((x) => x.source && x.source.kind === "pasted_conversation" && x.source.fingerprint === fp) : null;
    if (twin) throw new Error("This conversation was already imported, as “" + (twin.conversation.title || "untitled session") + "”. Nothing was added.");
    const s = S.create({ companionVersion: VERSION, title: String(title || "").slice(0, 300), purpose, projectLabel, splProjectId, activityId, studentIdentifier });
    S.fromPaste(s, list, meta || {});
    await DB.put(s); await local.set({ activeId: s.id }); await badge(); notify();
    return { id: s.id, turns: s.turns.length, gaps: s.gaps.reduce((a, g) => a + (g.count || 1), 0) };
  },
  // Conversations the researcher selected from the service's official data export: each becomes a closed session of its
  // own. Only the selected conversations are kept; the rest of the export is not stored. The same conversation is not
  // imported twice.
  async importConversations({ conversations, purpose, projectLabel, splProjectId, activityId, studentIdentifier }) {
    const { consent } = await local.get("consent");
    if (!consent) throw new Error("Read and accept how the Companion works first.");
    const list = (Array.isArray(conversations) ? conversations : []).filter((pc) => pc && Array.isArray(pc.nodes) && pc.nodes.length).slice(0, 500);
    if (!list.length) throw new Error("Select at least one conversation.");
    const existing = await DB.all();
    const have = new Set(existing.filter((x) => x.source && x.source.kind === "provider_export").map((x) => x.conversation.id + "|" + x.turns.length));
    const ids = []; let skipped = 0;
    for (const pc of list) {
      const nodes = pc.nodes.filter((n) => n && (n.role === "researcher" || n.role === "ai") && typeof n.text === "string").slice(0, 20000);
      if (pc.id && have.has(String(pc.id) + "|" + nodes.length)) { skipped++; continue; }
      const s = S.create({ companionVersion: VERSION, title: String(pc.title || "").slice(0, 300), purpose, projectLabel, splProjectId, activityId, studentIdentifier });
      S.fromExport(s, { nodes, activeKey: pc.activeKey, title: pc.title, id: pc.id, provider: pc.provider, created: pc.created, updated: pc.updated });
      if (pc.linearAssumed) s.events.push({ type: "order_assumed", at: now(), detail: "The export gives no links between messages, so they were taken in the order listed; branches, if any, could not be identified." });
      await DB.put(s); ids.push(s.id);
    }
    if (ids.length) await local.set({ activeId: ids[0] });
    await badge(); notify();
    return { imported: ids.length, skipped };
  },
  async update({ id, fields }) {
    const s = await DB.get(id);
    const allow = { title: (v) => (s.conversation.title = String(v).slice(0, 300)), projectLabel: (v) => (s.project.label = String(v).slice(0, 200)), splProjectId: (v) => (s.project.splProjectId = String(v).slice(0, 80)),
      purpose: (v) => (s.purpose = v === "teaching" ? "teaching" : "research"), activityId: (v) => (s.teaching.activityId = String(v).slice(0, 80)), studentIdentifier: (v) => (s.teaching.studentIdentifier = String(v).slice(0, 80)),
      model: (v) => (s.declared.model = String(v).slice(0, 200)), notes: (v) => (s.declared.notes = String(v).slice(0, 4000)), reviewed: (v) => { s.reviewed = !!v; s.approvedAt = v ? now() : ""; } };
    Object.keys(fields || {}).forEach((k) => { if (allow[k]) allow[k](fields[k]); });
    if (!("reviewed" in (fields || {}))) { s.reviewed = false; s.approvedAt = ""; }   // any change asks for a fresh review
    return save(s);
  },
  async mark({ id, turnId, text, key, note }) { const s = await DB.get(id); const r = S.markClaim(s, turnId, text, { key, note }); if (!r.ok) throw new Error("Choose a recorded turn and the passage to mark."); s.reviewed = false; return save(s); },
  async develop({ id, claimId, turnId, development, note }) { const s = await DB.get(id); if (!S.addDevelopment(s, claimId, turnId, development, note)) throw new Error("That development could not be recorded."); s.reviewed = false; return save(s); },
  async annotate({ id, turnId, text }) { const s = await DB.get(id); if (!S.annotate(s, turnId, text)) throw new Error("Write the annotation first."); s.reviewed = false; return save(s); },
  // 0.4.1: restoring a missing message by pasting it into its gap; nothing else changes
  async repairGap({ id, gapId, role, text, allowDuplicate }) {
    const s = await DB.get(id); if (!s) throw new Error("That session is not here.");
    const r = self.SPLC.repair.fillGap(s, gapId, { role, text, via: "repair", allowDuplicate: !!allowDuplicate });
    if (r.error) throw new Error(r.error);
    if (r.warning) return { warning: r.warning, duplicateOf: r.duplicateOf };
    s.reviewed = false; await save(s); return { turnId: r.turn.turnId, status: self.SPLC.repair.status(s) };
  },
  // supplementing from another copy: first what would change (nothing is saved), then only what the researcher accepted.
  // The plan is worked out again here from the same copy, so the panel cannot apply anything the alignment did not propose.
  async supplementPlan({ id, turns }) { const s = await DB.get(id); if (!s) throw new Error("That session is not here."); return self.SPLC.repair.align(s, Array.isArray(turns) ? turns : []); },
  async supplementApply({ id, turns, accepted, meta }) {
    const s = await DB.get(id); if (!s) throw new Error("That session is not here.");
    const plan = self.SPLC.repair.align(s, Array.isArray(turns) ? turns : []);
    if (meta && meta.signature && meta.signature !== self.SPLC.repair.signature(plan)) throw new Error("The conversation changed since these proposals were made. Review them again; nothing was changed.");
    const ok = {}; plan.proposals.forEach((p) => { if (accepted && accepted[p.id] === true) ok[p.id] = true; });
    const r = self.SPLC.repair.applySupplement(s, plan, ok, meta || {});
    s.reviewed = false; await save(s); return { result: r.result, supplement: r.supplement.id, status: self.SPLC.repair.status(s) };
  },
  async declareOrigin({ id, turnId, origin }) { const s = await DB.get(id); const r = self.SPLC.repair.declareOrigin(s, turnId, origin || {}); if (r.error) throw new Error(r.error); s.reviewed = false; await save(s); return r.origin; },
  async removeOrigin({ id, turnId, originId }) { const s = await DB.get(id); if (!self.SPLC.repair.removeOrigin(s, turnId, originId)) throw new Error("Nothing to remove."); s.reviewed = false; return save(s); },
  async removeTurn({ id, turnId }) { const s = await DB.get(id); S.removeTurn(s, turnId); s.reviewed = false; return save(s); },
  async suggest({ id }) { const s = await DB.get(id); const have = new Set(s.redaction.terms.map((t) => t.text)); return X.suggest(s.turns.map((t) => t.text).concat([s.conversation.title], s.source && s.source.link ? [s.source.link.url] : [])).filter((x) => !have.has(x.text)); },
  async redact({ id, term, reason, remove }) {
    const s = await DB.get(id);
    if (remove) s.redaction.terms = s.redaction.terms.filter((t) => t.text !== term);
    else if (term && !s.redaction.terms.some((t) => t.text === term)) s.redaction.terms.push({ text: String(term), reason: String(reason || "redacted").slice(0, 60) });
    s.reviewed = false; return save(s);
  },
  async exportFile({ id, ids }) {
    const list = await Promise.all((ids && ids.length ? ids : [id]).map((x) => DB.get(x)));
    if (list.some((s) => !s)) throw new Error("A selected session no longer exists.");
    const notOk = list.filter((s) => !s.reviewed);
    if (notOk.length) throw new Error("Review and approve " + (notOk.length === 1 ? "“" + (notOk[0].conversation.title || "the session") + "”" : notOk.length + " of the selected sessions") + " first.");
    return R.transferFiles(list, { companionVersion: VERSION });
  },
  // the record alone, readable by every version of Scholarly Prompt Lab from 1.8.0 (no Companion wrapper)
  async exportRecord({ id }) { const s = await DB.get(id); if (!s.reviewed) throw new Error("Approve the session first."); return R.build(s, { companionVersion: VERSION }); },
  async backup() { return { format: "spl-companion-backup", format_version: "1.0", companion_version: VERSION, exported_at: now(), sessions: await DB.all() }; },
  async restore({ file }) {
    if (!file || file.format !== "spl-companion-backup" || !Array.isArray(file.sessions)) throw new Error("That is not a backup file of the Research Companion.");
    if (parseInt(String(file.format_version).split(".")[0], 10) !== 1) throw new Error("That backup was made by a newer Research Companion.");
    let added = 0, kept = 0;
    for (const s of file.sessions) {
      if (!s || typeof s.id !== "string" || !Array.isArray(s.turns) || !s.conversation) continue;
      if (await DB.get(s.id)) { kept++; continue; }          // never overwrites a session already here
      if (s.status === "recording") s.status = "paused";
      await DB.put(s); added++;
    }
    notify(); return { added, kept };
  },
  async remove({ id }) { await DB.remove(id); await self.SPLC.files.remove(id).catch(() => {}); const { activeId } = await local.get("activeId"); if (activeId === id) await chrome.storage.local.remove("activeId"); await badge(); notify(); return true; },
  async removeAll() { await DB.clear(); await self.SPLC.files.clear().catch(() => {}); await chrome.storage.local.remove(["activeId", "pending", "transfer", "prefs"]); await badge(); notify(); return true; },
  // The researcher asks to transfer an approved session: the Lab is opened, and may collect this one record, once,
  // within ten minutes. Any other page, a second request, or a later one gets nothing.
  async prepareTransfer({ id, ids, splUrl }) {
    const list = ids && ids.length ? ids : [id];
    for (const x of list) { const s = await DB.get(x); if (!s || !s.reviewed) throw new Error("Review and approve every selected session first."); }
    const nonce = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
    await local.set({ transfer: { ids: list, nonce, expires: Date.now() + TRANSFER_MINUTES * 60000 } });
    const { labAddress } = await local.get("labAddress");
    const local1 = splUrl || labAddress || "";
    const base = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(local1) ? local1 : SPL_URL;
    const url = base + "?companion=" + encodeURIComponent(chrome.runtime.id) + "#companion-" + nonce;
    await chrome.tabs.create({ url });
    return { url };
  }
};
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (sender.id !== chrome.runtime.id || !msg || !handlers[msg.type]) return false;
  handlers[msg.type](msg).then((v) => reply({ ok: true, value: v }), (e) => reply({ ok: false, error: String(e && e.message || e) }));
  return true;
});

/* ---------- Scholarly Prompt Lab collects an approved transfer ---------- */
chrome.runtime.onMessageExternal.addListener((msg, sender, reply) => {
  (async () => {
    let origin = ""; try { origin = new URL(sender.url || sender.origin || "").origin; } catch (e) { /* no origin */ }
    if (!ALLOWED.some((r) => r.test(origin))) return { ok: false, error: "not allowed" };
    const { transfer } = await local.get("transfer");
    if (msg && msg.type === "spl-companion-hello") return { ok: true, companion: VERSION, formats: [R.TRANSFER_FORMAT + "/" + R.TRANSFER_VERSION], pending: !!(transfer && transfer.expires > Date.now()) };
    if (!transfer || !msg || typeof msg.nonce !== "string" || msg.nonce !== transfer.nonce || transfer.expires < Date.now()) return { ok: false, error: "No transfer is waiting. Choose Transfer to Scholarly Prompt Lab in the Companion." };
    const list = await Promise.all((transfer.ids || [transfer.id]).map((x) => DB.get(x)));
    if (list.some((s) => !s || !s.reviewed)) return { ok: false, error: "A session is no longer approved for transfer." };
    if (msg.type === "spl-companion-pull") return { ok: true, file: R.transferFiles(list, { companionVersion: VERSION }) };
    if (msg.type === "spl-companion-ack") {
      await chrome.storage.local.remove("transfer");
      const result = String(msg.result || "").slice(0, 200);
      for (const s of list) { s.transfers.push({ at: now(), to: origin, result }); s.events.push({ type: "transferred", at: now(), detail: "to " + origin + ": " + result }); await DB.put(s); }
      await badge(); notify();
      return { ok: true };
    }
    return { ok: false, error: "unknown request" };
  })().then(reply, (e) => reply({ ok: false, error: String(e && e.message || e) }));
  return true;
});
