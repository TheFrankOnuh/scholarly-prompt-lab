/* Scholarly Prompt Lab — Research Companion: from a session to an SPL Research Session Record.
   The record follows schemas/spl-research-session-record.schema.json (schema 0.2), so Scholarly Prompt Lab reads it
   with the import it already has (Research Interaction → Research conversation → Import; Teaching Mode → Research
   interaction). The transfer file wraps the record with what the Companion adds and the versions involved.

   Every value says where it comes from:
   - system_recorded: recorded by the Companion (the page address, the time the researcher added a turn);
   - researcher_reported: declared by the researcher in the side panel (for example the model);
   - status "unknown" with a reason: what the Companion cannot establish. Nothing is inferred. */
(function (root) {
  "use strict";
  var SPLC = root.SPLC || {};
  var RECORD_FORMAT = "spl-research-session-record";
  var RECORD_SCHEMA = "0.2";
  var TRANSFER_FORMAT = "spl-companion-transfer";
  var TRANSFER_VERSION = "1.0";          // the major number changes only if Scholarly Prompt Lab could not read it
  // web addresses of AI services the researcher may record from; used only to name the service in the record
  var SERVICES = [
    { host: /(^|\.)chatgpt\.com$|(^|\.)chat\.openai\.com$/, provider: "OpenAI", product: "ChatGPT" },
    { host: /(^|\.)claude\.ai$/, provider: "Anthropic", product: "Claude" },
    { host: /(^|\.)gemini\.google\.com$/, provider: "Google", product: "Gemini" },
    { host: /(^|\.)perplexity\.ai$/, provider: "Perplexity", product: "Perplexity" },
    { host: /(^|\.)copilot\.microsoft\.com$/, provider: "Microsoft", product: "Microsoft Copilot" },
    { host: /(^|\.)chat\.deepseek\.com$/, provider: "DeepSeek", product: "DeepSeek" },
    { host: /(^|\.)grok\.com$/, provider: "xAI", product: "Grok" }
  ];
  function str(v) { return typeof v === "string" ? v : v == null ? "" : String(v); }
  function serviceOf(url) {
    var h = ""; try { h = new URL(url).hostname; } catch (e) { return null; }
    for (var i = 0; i < SERVICES.length; i++) if (SERVICES[i].host.test(h)) return { provider: SERVICES[i].provider, product: SERVICES[i].product, host: h };
    return { provider: "", product: "", host: h };
  }
  function prov(origin, extra) { return Object.assign({ origin: origin, verification: "unreviewed" }, extra || {}); }
  function known(value, origin, ref, at) { return { assertions: [{ value: value, status: "known", provenance: prov(origin, { source_ref: ref, recorded_at: at }) }] }; }
  function unknown(reason, status) { return { assertions: [{ status: status || "unknown", reason: reason, provenance: prov("system_recorded") }] }; }

  // o: { companionVersion, redact: true|false }
  function build(s, o) {
    o = o || {};
    var R = SPLC.redact, terms = o.redact === false ? [] : (s.redaction && s.redaction.terms) || [];
    var red = function (t) { return R && terms.length ? R.apply(t, terms) : t; };
    var src = "SPL Research Companion " + str(o.companionVersion || s.companionVersion);
    var svc = serviceOf(s.conversation.url) || { provider: "", product: "", host: "" };
    var ids = {}; s.turns.forEach(function (t) { ids[t.key] = t.turnId; });
    var turns = s.turns.map(function (t, i) {
      var how = t.via === "selection" ? "selected on the page and added by the researcher" : t.via === "paste" ? "pasted by the researcher" : "recorded from the page";
      var out = {
        turn_id: t.turnId, position: i + 1, parent_id: t.parentKey && ids[t.parentKey] ? ids[t.parentKey] : null,
        role: t.role, kind: "substantive", text: red(t.text), text_status: "original",
        timestamp: t.observedAt,
        provenance: prov("system_recorded", { source_ref: src + "; " + how + (t.pageUrl ? "; " + t.pageUrl : ""), recorded_at: t.observedAt })
      };
      if (t.editedFrom) out.edited_from = t.editedFrom;
      if (t.regeneratedFrom) out.regenerated_from = t.regeneratedFrom;
      if (t.citations && t.citations.length) out.references = t.citations.map(function (c) { return c.url; });
      return out;
    });
    var meta = {
      ai_provider: svc.provider ? known(svc.provider, "system_recorded", "page address " + svc.host, s.createdAt) : unknown("The page address does not identify the AI service."),
      ai_product: svc.product ? known(svc.product, "system_recorded", "page address " + svc.host, s.createdAt) : unknown("The page address does not identify the AI service."),
      model_name: s.declared.model
        ? { assertions: [{ value: s.declared.model, status: "confirmation_required", provenance: prov("researcher_reported", { recorded_at: s.updatedAt }), reason: "Declared by the researcher in the Research Companion." }] }
        : (s.observedModel ? known(s.observedModel.value, "system_recorded", "shown on the page (" + s.observedModel.basis + ")", s.observedModel.at)
          : unknown("Not established: the Research Companion records a model only when the researcher declares it or the page itself names it, and never infers it.")),
      message_timestamps: known("Times at which each turn was added to the Research Companion, not the AI service's own timestamps.", "system_recorded", src, s.createdAt),
      access_method: known("Web interface" + (svc.host ? " (" + svc.host + ")" : "") + ", documented with the SPL Research Companion browser extension.", "system_recorded", src, s.createdAt),
      session_start: known(s.createdAt, "system_recorded", src + "; start of recording, not of the conversation", s.createdAt)
    };
    var stopped = s.events.filter(function (e) { return e.type === "recording_stopped"; }).pop();
    if (stopped) meta.session_end = known(stopped.at, "system_recorded", src + "; end of recording", stopped.at);
    var interrupted = s.events.some(function (e) { return e.type === "recording_interrupted" || e.type === "recording_paused"; }) || s.gaps.length;
    var notes = [
      "Recorded with the SPL Research Companion (version " + str(o.companionVersion || s.companionVersion) + "). The researcher added each turn deliberately, by selecting it on the page or pasting it; the Companion did not read the page automatically.",
      "The record documents the interaction. It does not establish who wrote a prompt, what the AI system is, or whether the conversation shown is complete.",
      s.declared.notes ? "Researcher's note: " + s.declared.notes : "",
      terms.length ? "Redacted before export: " + terms.length + " term" + (terms.length === 1 ? "" : "s") + " (" + terms.map(function (t) { return t.reason || "redacted"; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(", ") + "). The originals stay in the researcher's browser." : "",
      s.purpose === "teaching" && s.teaching.activityId ? "Teaching activity: " + s.teaching.activityId + "." : ""
    ].filter(Boolean).join("\n");
    var claims = s.marks.map(function (m) {
      return { id: m.id, text: red(m.text), turn_id: m.turnId, status: "confirmed", key: m.key || "", sources: "", researcherReading: red(m.note || ""),
        events: [{ type: "introduced", turn_id: m.turnId, origin: "researcher_reported", note: "Marked in the Research Companion" }].concat(m.developments.map(function (d) { return { type: d.type, turn_id: d.turnId, note: red(d.note), origin: "researcher_reported" }; })) };
    });
    var c = { researcher_prompts: 0, ai_responses: 0, administrative: 0, gaps: s.gaps.length };
    s.turns.forEach(function (t) { if (t.role === "researcher") c.researcher_prompts++; else c.ai_responses++; });
    return {
      format: RECORD_FORMAT, schema_version: RECORD_SCHEMA, protocol_version: null,
      session_id: s.sessionId, conversation_id: s.conversation.id || "", project_id: s.project.splProjectId || "",
      record_type: "transcript", title: red(s.conversation.title || "Research Companion session"), created_at: s.createdAt, lab_version: "",
      metadata: meta, turns: turns,
      gaps: s.gaps.map(function (g) { return { after_turn: g.after_turn, missing: g.missing, reason: g.reason, reported_by: g.reported_by, resolved: false }; }),
      counts: c,
      coverage: { status: interrupted ? "partial" : "unknown", basis: "none", prompts_missing: null, responses_missing: null },
      notes: notes,
      events: s.events.map(function (e) { return { type: "companion_" + e.type, at: e.at, detail: red(str(e.detail)) }; })
        .concat(s.annotations.map(function (a) { return { type: "companion_annotation", at: a.at, detail: (a.turnId ? a.turnId + ": " : "") + red(a.text) }; })),
      claims: claims,
      provenance: prov("system_recorded", { source_ref: src, recorded_at: s.updatedAt })
    };
  }

  // The file a researcher downloads, or the Companion hands to Scholarly Prompt Lab when they transfer it.
  function transferFile(s, o) {
    o = o || {};
    return {
      format: TRANSFER_FORMAT, format_version: TRANSFER_VERSION,
      companion_version: str(o.companionVersion || s.companionVersion), record_schema: RECORD_SCHEMA,
      exported_at: o.at || new Date().toISOString(),
      purpose: s.purpose, project_label: s.project.label, spl_project_id: s.project.splProjectId,
      teaching: s.purpose === "teaching" ? { activity_id: s.teaching.activityId, student_identifier: s.teaching.studentIdentifier } : null,
      redacted: !!(s.redaction && s.redaction.terms.length) && o.redact !== false,
      reviewed_by_researcher: !!s.reviewed, approved_at: s.approvedAt || "",
      record: build(s, o)
    };
  }
  // what Scholarly Prompt Lab checks before it imports a transfer file
  function readTransfer(o) {
    if (!o || typeof o !== "object") return { ok: false, reason: "not a file of the Research Companion" };
    if (o.format === RECORD_FORMAT) return { ok: true, record: o, wrapped: false };
    if (o.format !== TRANSFER_FORMAT) return { ok: false, reason: "not a file of the Research Companion" };
    var major = parseInt(str(o.format_version).split(".")[0], 10);
    if (major !== 1) return { ok: false, reason: major > 1 ? "made by a newer Research Companion than this version of the Lab can read" : "format" };
    if (!o.record || o.record.format !== RECORD_FORMAT) return { ok: false, reason: "it holds no research session record" };
    return { ok: true, record: o.record, wrapped: true, meta: o };
  }

  SPLC.record = { build: build, transferFile: transferFile, readTransfer: readTransfer, serviceOf: serviceOf, SERVICES: SERVICES,
    RECORD_FORMAT: RECORD_FORMAT, RECORD_SCHEMA: RECORD_SCHEMA, TRANSFER_FORMAT: TRANSFER_FORMAT, TRANSFER_VERSION: TRANSFER_VERSION };
  root.SPLC = SPLC;
})(typeof self !== "undefined" ? self : globalThis);
