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
  // the session's internal event names, as they appear in a record: a session is opened, paused and closed; the
  // Companion never records on its own
  var EVENT_NAMES = { recording_started: "session_opened", recording_paused: "session_paused", recording_resumed: "session_resumed", recording_stopped: "session_closed", recording_interrupted: "session_interrupted" };
  function str(v) { return typeof v === "string" ? v : v == null ? "" : String(v); }
  function serviceOf(url) {
    var h = ""; try { h = new URL(url).hostname; } catch (e) { return null; }
    for (var i = 0; i < SERVICES.length; i++) if (SERVICES[i].host.test(h)) return { provider: SERVICES[i].provider, product: SERVICES[i].product, host: h };
    return { provider: "", product: "", host: h };
  }
  function prov(origin, extra) { return Object.assign({ origin: origin, verification: "unreviewed" }, extra || {}); }
  function known(value, origin, ref, at) { return { assertions: [{ value: value, status: "known", provenance: prov(origin, { source_ref: ref, recorded_at: at }) }] }; }
  function unknown(reason, status) { return { assertions: [{ status: status || "unknown", reason: reason, provenance: prov("system_recorded") }] }; }

  // how a message supplied by the researcher after the import got into the record
  function suppliedHow(t) {
    var sp = t.supplied || {};
    return (t.via === "repair" ? "supplied by the researcher on " + str(sp.at).slice(0, 10) + ", pasted into the place of a message missing from the source" : "taken on " + str(sp.at).slice(0, 10) + " from " + (sp.source || "a supplementary copy") + " (" + (sp.supplement || "") + "), aligned with the conversation and confirmed by the researcher" + (t.fillsGap ? "" : "; the original source had no marker at this place")) +
      (sp.gapPage ? "; the missing message was on page " + sp.gapPage + " of the original source" : "") + "; no interaction time is known";
  }
  // o: { companionVersion, redact: true|false }
  function build(s, o) {
    var RP = root.SPLC.repair, st = RP && s.source && s.source.kind === "pasted_conversation" ? RP.status(s) : null;
    o = o || {};
    var R = SPLC.redact, terms = o.redact === false ? [] : (s.redaction && s.redaction.terms) || [];
    var red = function (t) { return R && terms.length ? R.apply(t, terms) : t; };
    var src = "SPL Research Companion " + str(o.companionVersion || s.companionVersion);
    var svc = serviceOf(s.conversation.url) || { provider: "", product: "", host: "" };
    var ids = {}; s.turns.forEach(function (t) { ids[t.key] = t.turnId; });
    var turns = s.turns.map(function (t, i) {
      var how = t.via === "repair" || t.via === "supplement" ? suppliedHow(t)
        : t.via === "selection" ? "selected on the page and added by the researcher" : t.via === "paste" ? "pasted by the researcher"
        : t.via === "paste-conversation" ? (s.source && s.source.fileType === "PDF" ? "from the conversation the researcher printed to PDF" + (t.sourcePages ? ", page " + (t.sourcePages[0] === t.sourcePages[1] ? t.sourcePages[0] : t.sourcePages[0] + "–" + t.sourcePages[1]) : "") + (s.source.fileName ? " of “" + s.source.fileName + "”" : "") + (t.attachmentOnly ? "; only an attachment card is printed" : "") + (t.sourceNote ? "; " + t.sourceNote : "")
          : s.source && s.source.input === "file" ? "from a file of the conversation saved by the researcher" : "from a copy of the conversation pasted by the researcher") : t.via === "export" ? "from the AI service's data export" : "recorded from the page";
      if (t.via === "export") {
        var ex = {
          turn_id: t.turnId, position: i + 1, parent_id: t.parentKey && ids[t.parentKey] ? ids[t.parentKey] : null,
          role: t.role, kind: "substantive", text: red(t.text), text_status: "original", timestamp: t.providerTime || null, on_active_path: t.onActivePath !== false,
          provenance: prov("provider_recorded", { source_ref: src + "; " + how + " (" + str(s.source && s.source.provider) + ")", recorded_at: t.observedAt })
        };
        if (t.model) ex.model = known(t.model.value, "provider_recorded", "the service's data export", t.observedAt);
        if (t.editedFrom) ex.edited_from = t.editedFrom;
        if (t.regeneratedFrom) ex.regenerated_from = t.regeneratedFrom;
        return ex;
      }
      var supplied = t.via === "repair" || t.via === "supplement";
      var out = {
        turn_id: t.turnId, position: i + 1, parent_id: t.parentKey && ids[t.parentKey] ? ids[t.parentKey] : null,
        role: t.role, kind: "substantive", text: red(t.text), text_status: "original",
        // no interaction time is known for a copied, printed or supplied message, and none is invented
        timestamp: t.via === "paste-conversation" || supplied ? null : t.observedAt,
        provenance: prov(supplied ? "researcher_reported" : "system_recorded", { source_ref: src + "; " + how + (t.pageUrl ? "; " + t.pageUrl : ""), recorded_at: supplied ? t.supplied.at : t.observedAt })
      };
      // where material in the message came from, as the researcher declared it; the speaker and the wording are unchanged
      if (t.contentOrigins && t.contentOrigins.length) out.content_origins = t.contentOrigins.map(function (c) { return { id: c.id, type: c.type, source: red(c.from || ""), excerpt: red(c.excerpt || ""), note: red(c.note || ""), declared_by: "researcher", declared_at: c.at }; });
      if (t.editedFrom) out.edited_from = t.editedFrom;
      if (t.regeneratedFrom) out.regenerated_from = t.regeneratedFrom;
      if (t.citations && t.citations.length) out.references = t.citations.map(function (c) { return c.url; });
      return out;
    });
    var fromExport = s.source && s.source.kind === "provider_export";
    var fromPaste = s.source && s.source.kind === "pasted_conversation";
    var pastedPlatform = fromPaste && s.source.platform ? s.source.platform : "";
    var fileIn = fromPaste && s.source.input === "file";
    var exportModels = fromExport ? s.turns.filter(function (t) { return t.model; }).map(function (t) { return t.model.value; }).filter(function (v, i, a) { return a.indexOf(v) === i; }) : [];
    var meta = {
      ai_provider: svc.provider ? known(svc.provider, "system_recorded", "page address " + svc.host, s.createdAt) : unknown(fromPaste ? "Not established from the pasted copy." : "The page address does not identify the AI service."),
      ai_product: pastedPlatform ? (s.source.platformBasis === "declared"
          ? { assertions: [{ value: pastedPlatform, status: "confirmation_required", provenance: prov("researcher_reported", { recorded_at: s.createdAt }), reason: "Declared by the researcher when importing the " + (fileIn ? "saved file." : "pasted conversation.") }] }
          : s.source.platformBasis === "link"
          ? known(pastedPlatform, "system_recorded", "identified from the address of the conversation (" + str(s.source.link && s.source.link.host) + ")" + (s.source.link && s.source.link.basis === "file" ? ", recorded in the saved file" : ", supplied by the researcher"), s.createdAt)
          : known(pastedPlatform, "system_recorded", "identified from the speaker " + (s.source.platformBasis === "markers" ? "markers" : "labels") + " in the " + (fileIn ? "saved file" : "pasted copy"), s.createdAt))
        : svc.product ? known(svc.product, "system_recorded", "page address " + svc.host, s.createdAt) : unknown(fromPaste ? "Not established from the pasted copy." : "The page address does not identify the AI service."),
      model_name: exportModels.length ? known(exportModels.join("; "), "provider_recorded", "the service's data export", s.createdAt) : s.declared.model
        ? { assertions: [{ value: s.declared.model, status: "confirmation_required", provenance: prov("researcher_reported", { recorded_at: s.updatedAt }), reason: "Declared by the researcher in the Research Companion." }] }
        : (s.observedModel ? known(s.observedModel.value, "system_recorded", "shown on the page (" + s.observedModel.basis + ")", s.observedModel.at)
          : unknown("Not established: the Research Companion records a model only when the researcher declares it or the page itself names it, and never infers it.")),
      message_timestamps: fromPaste ? unknown("Not available: a " + (fileIn ? "saved page or file" : "pasted copy") + " of a conversation carries no timestamps the Companion can rely on, and it does not invent them.", "not_exposed") : fromExport ? known("The AI service's own timestamps, from its data export.", "provider_recorded", "the service's data export", s.createdAt)
        : known("Times at which each turn was added to the Research Companion, not the AI service's own timestamps.", "system_recorded", src, s.createdAt),
      access_method: fromPaste ? known(fileIn ? (s.source.fileType === "PDF" ? "Conversation printed to PDF by the researcher from the AI service's page (not an official export) and imported with the SPL Research Companion; read on the researcher's device with " + str(s.source.pdf && s.source.pdf.parser) + "." : "Conversation saved as a file (" + str(s.source.fileType) + ") by the researcher and imported with the SPL Research Companion; read on the researcher's device.") : "Conversation copied by the researcher and pasted into the SPL Research Companion; read on the researcher's device.", "system_recorded", src, s.createdAt)
        : known("Web interface" + (svc.host ? " (" + svc.host + ")" : "") + ", documented with the SPL Research Companion browser extension.", "system_recorded", src, s.createdAt),
      session_start: known(s.createdAt, "system_recorded", src + "; start of recording, not of the conversation", s.createdAt)
    };
    // the address of the conversation, as provenance only: supplied by the researcher or recorded in the saved file, never opened
    if (fromPaste && s.source.link) meta.shared_link = { assertions: [{ value: red(s.source.link.url), status: "known", provenance: prov(s.source.link.basis === "file" ? "system_recorded" : "researcher_reported", { source_ref: (s.source.link.basis === "file" ? "recorded in the saved file " + str(s.source.fileName) : "supplied by the researcher") + "; " + str(s.source.link.kind) + "; not opened or retrieved by the Companion", recorded_at: s.createdAt }) }] };
    var stopped = s.events.filter(function (e) { return e.type === "recording_stopped"; }).pop();
    if (stopped) meta.session_end = known(stopped.at, "system_recorded", src + "; end of recording", stopped.at);
    var interrupted = s.events.some(function (e) { return e.type === "recording_interrupted" || e.type === "recording_paused"; }) || s.gaps.length;
    var notes = [
      fromPaste ? "Imported with the SPL Research Companion (version " + str(o.companionVersion || s.companionVersion) + ") from " + (fileIn ? (s.source.fileType === "PDF" ? "a conversation the researcher printed to PDF (“" + str(s.source.fileName) + "”, " + (s.source.pdf ? s.source.pdf.pages + " pages, printed " + (s.source.pdf.printedAt || "at an unrecorded time") + ", read on " + str(s.source.pdf.extractedAt).slice(0, 10) + " with " + s.source.pdf.parser : "") + ")" : "a conversation the researcher saved as a file (" + str(s.source.fileType) + (s.source.fileName ? ", “" + str(s.source.fileName) + "”" : "") + ")") : "a conversation the researcher copied and pasted") + " (" + str(s.source.method) + ")." + (s.source.fileType === "PDF" ? " A printed PDF is not an official export: it carries no timestamps, models or other versions of a turn, and contains only what the service showed when it was printed." : "") + (s.gaps.length ? " " + s.gaps.reduce(function (a, g) { return a + (g.count || 1); }, 0) + " speaker marker(s) in the source had no recoverable text; each is recorded as a gap in its place, and nothing was added in its place." +
          (st && (st.restored.repair || st.restored.supplement) ? " Afterwards the researcher restored " + (st.restored.repair + st.restored.supplement) + " of them (" + st.restored.repair + " pasted into the gap by the researcher, " + st.restored.supplement + " from supplementary copies they confirmed); each restored message is marked as supplied by the researcher, with the date it was supplied, and has no interaction time." : "") +
          (st && st.missing ? " " + st.missing + " still missing: this record is partial." : st ? " None is still missing, but completeness cannot be established from the sources." : " This record is partial.") : "") +
        (st && st.inserted ? " " + st.inserted + " message(s) the original source had no marker for were added from supplementary copies, at the researcher's confirmation." : "") +
        ((s.supplements || []).length ? " Supplementary copies: " + s.supplements.map(function (u) { return u.id + " " + u.label + " (" + str(u.at).slice(0, 10) + ")"; }).join("; ") + "." : "") +
        ((s.discrepancies || []).length ? " " + s.discrepancies.length + " message(s) are worded differently in a supplementary copy; the original wording is kept and the other version is listed under discrepancies." : "") + (s.source.incomplete ? " The source itself holds only part of the conversation." : "") + " The wording is as " + (fileIn ? "saved" : "pasted") + "; nothing was summarised or rewritten. No timestamps, models or branches are taken from it, and none were added." +
          (s.source.link ? " Address of the conversation (" + str(s.source.link.kind) + "): " + red(str(s.source.link.url)) + ", recorded as provenance only; the Companion did not open or retrieve it." : "") +
          (s.source.flagged ? " " + s.source.flagged + " section(s) could not be attributed to a speaker automatically; " + (s.source.corrected || 0) + " were corrected by the researcher, and the rest were left out of the turns but kept in the original paste." : "") +
          (s.source.notes && s.source.notes.length ? " " + s.source.notes.join(" ") : "")
        : fromExport ? "Taken with the SPL Research Companion (version " + str(o.companionVersion || s.companionVersion) + ") from the AI service's own data export (" + str(s.source.provider) + "), chosen by the researcher. Timestamps and models are the service's."
        : "Recorded with the SPL Research Companion (version " + str(o.companionVersion || s.companionVersion) + "). The researcher added each turn deliberately, by selecting it on the page, or by pasting a turn or a copy of the conversation; the Companion did not read the page automatically.",
      "The record documents the interaction. It does not establish who wrote a prompt, what the AI system is, or whether the conversation shown is complete.",
      s.declared.notes ? "Researcher's note: " + s.declared.notes : "",
      terms.length ? "Redacted before export: " + terms.length + " term" + (terms.length === 1 ? "" : "s") + " (" + terms.map(function (t) { return t.reason || "redacted"; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(", ") + "). The originals stay in the researcher's browser." : "",
      s.purpose === "teaching" && s.teaching.activityId ? "Teaching activity: " + s.teaching.activityId + "." : ""
    ].filter(Boolean).join("\n");
    var claims = s.marks.map(function (m) {
      return { id: m.id, text: red(m.text), turn_id: m.turnId, status: "confirmed", key: m.key || "", sources: "", researcherReading: red(m.note || ""),
        events: [{ type: "introduced", turn_id: m.turnId, origin: "researcher_reported", note: "Marked in the Research Companion" }].concat(m.developments.map(function (d) { return { type: d.type, turn_id: d.turnId, note: red(d.note), origin: "researcher_reported" }; })) };
    });
    var c = { researcher_prompts: 0, ai_responses: 0, administrative: 0, gaps: s.gaps.filter(function (g) { return !g.resolved; }).length };
    s.turns.forEach(function (t) { if (t.role === "researcher") c.researcher_prompts++; else c.ai_responses++; });
    return {
      format: RECORD_FORMAT, schema_version: RECORD_SCHEMA, protocol_version: null,
      session_id: s.sessionId, conversation_id: s.conversation.id || "", project_id: s.project.splProjectId || "",
      record_type: fromExport ? "provider_export" : "transcript", title: red(s.conversation.title || "Research Companion session"), created_at: s.createdAt, lab_version: "",
      metadata: meta, turns: turns,
      // every gap keeps its place; a restored one is resolved, with the message that restored it
      gaps: s.gaps.map(function (g) { var o2 = { after_turn: g.after_turn, missing: g.missing, reason: g.reason, reported_by: g.reported_by, resolved: !!g.resolved }; if (g.resolved && g.resolved_by) o2.resolved_by = g.resolved_by; if (g.seq) o2.position_in_source = g.seq; if (g.page) o2.page = g.page; return o2; }),
      discrepancies: (s.discrepancies || []).map(function (d) { return { turn_id: d.turnId, status: "conflict", imported_text: red(d.text), artefact: d.supplement || "", resolved: !!d.resolved }; }),
      counts: c,
      coverage: st ? { status: st.partial || s.events.some(function (e) { return e.type === "recording_interrupted" || e.type === "recording_paused"; }) ? "partial" : "unknown", basis: "none",
          prompts_missing: s.gaps.length ? st.open.prompts : null, responses_missing: s.gaps.length ? st.open.responses : null }
        : { status: interrupted ? "partial" : "unknown", basis: fromExport ? "provider_export" : "none", prompts_missing: null, responses_missing: null },
      notes: notes,
      events: s.events.map(function (e) { return { type: "companion_" + (EVENT_NAMES[e.type] || e.type), at: e.at, detail: red(str(e.detail)) }; })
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
  // Several sessions the researcher selected, in one file (format 1.1: a list of records). One session keeps format 1.0.
  function transferFiles(list, o) {
    o = o || {};
    if (list.length === 1) return transferFile(list[0], o);
    return {
      format: TRANSFER_FORMAT, format_version: "1.1",
      companion_version: str(o.companionVersion || list[0].companionVersion), record_schema: RECORD_SCHEMA,
      exported_at: o.at || new Date().toISOString(),
      sessions: list.map(function (s) { return { purpose: s.purpose, project_label: s.project.label, spl_project_id: s.project.splProjectId, redacted: !!(s.redaction && s.redaction.terms.length) && o.redact !== false, reviewed_by_researcher: !!s.reviewed, approved_at: s.approvedAt || "" }; }),
      records: list.map(function (s) { return build(s, o); })
    };
  }
  // what Scholarly Prompt Lab checks before it imports a transfer file
  function readTransfer(o) {
    if (!o || typeof o !== "object") return { ok: false, reason: "not a file of the Research Companion" };
    if (o.format === RECORD_FORMAT) return { ok: true, record: o, wrapped: false };
    if (o.format !== TRANSFER_FORMAT) return { ok: false, reason: "not a file of the Research Companion" };
    var major = parseInt(str(o.format_version).split(".")[0], 10);
    if (major !== 1) return { ok: false, reason: major > 1 ? "made by a newer Research Companion than this version of the Lab can read" : "format" };
    var recs = Array.isArray(o.records) ? o.records : o.record ? [o.record] : [];
    if (!recs.length || recs.some(function (r) { return !r || r.format !== RECORD_FORMAT; })) return { ok: false, reason: "it holds no research session record" };
    return { ok: true, record: recs[0], records: recs, wrapped: true, meta: o };
  }

  SPLC.record = { build: build, transferFile: transferFile, transferFiles: transferFiles, readTransfer: readTransfer, serviceOf: serviceOf, SERVICES: SERVICES,
    RECORD_FORMAT: RECORD_FORMAT, RECORD_SCHEMA: RECORD_SCHEMA, TRANSFER_FORMAT: TRANSFER_FORMAT, TRANSFER_VERSION: TRANSFER_VERSION };
  root.SPLC = SPLC;
})(typeof self !== "undefined" ? self : globalThis);
