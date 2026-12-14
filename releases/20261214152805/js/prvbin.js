/* ============================================================
   Programme de révision · Supprimer, modifier, corbeille et historique
   - Mémos : ✎ Modifier et 🗑 Supprimer sur chaque feuille (dont la Note de synthèse) et dans « Mémos de révision ».
   - Commentaire / note du réviseur : 🗑 Effacer et 🕘 Versions (rétablir une version précédente).
   - Lignes des feuilles de travail et feuille entière (↺ Réinitialiser) : suppression vers la corbeille.
   - Onglet « Corbeille et historique » : restauration en un clic ; suppression définitive réservée à l'éditeur.
   - Réglages : Paramètres › Programme de révision : corbeille et historique (Oui / Non).
   ============================================================ */
(function () {
  if (typeof VIEWS === "undefined" || typeof prvSt !== "function") return;
  const cfg = () => Object.assign({ on: 1, conf: 1 }, (typeof S !== "undefined" && S && S.prvBinCfg) || {});
  const me = () => { try { return prvMe(); } catch (e) { return "Utilisateur"; } };
  const now = () => new Date().toISOString();
  const X0 = () => { const X = prvSt(); X.trash ||= []; X.hist ||= []; return X; };
  const lib = k => { try { const d = prvDef(k); return d ? d[2] : (k ? k : "Dossier"); } catch (e) { return k || ""; } };
  const when = iso => { try { const d = new Date(iso); return frDate(iso.slice(0, 10)) + " à " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); } catch (e) { return iso || ""; } };
  const log = (what, k, det, extra) => { const X = X0(); X.hist.unshift(Object.assign({ id: uid(), at: now(), by: me(), what, k: k || "", det: String(det || "").slice(0, 220) }, extra || {})); if (X.hist.length > 400) X.hist.length = 400; };
  const toBin = (kind, k, data, extra) => { const X = X0(); X.trash.unshift(Object.assign({ id: uid(), kind, k: k || "", data: deep(data), at: now(), by: me() }, extra || {})); };
  const KIND = { memo: "Mémo", ligne: "Ligne de feuille", note: "Commentaire / note", feuille: "Feuille complète" };
  const short = (s, n = 90) => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n) + "…" : s; };
  const ask = (title, msg, yes, fn) => { if (cfg().conf) confirmBox(title, msg, yes, fn, true); else fn(); };
  const memoById = id => prvSt().memo.find(m => m.id === id);

  /* ---------- mémos ---------- */
  const _mdel = ACT.prvMemoDel;
  ACT.prvMemoDel = el => { const X = X0(); const m = el.dataset.id ? memoById(el.dataset.id) : X.memo[+el.dataset.i]; if (!m) return;
    const go = () => { const i = X.memo.indexOf(m); if (i < 0) return; X.memo.splice(i, 1); if (cfg().on) { toBin("memo", m.tool, m, { idx: i }); } log("Mémo supprimé", m.tool, m.txt); Store.touch(); render(); toast(cfg().on ? "Mémo supprimé : il est dans la corbeille du programme de révision." : "Mémo supprimé."); };
    ask("Supprimer le mémo", `« ${esc(short(m.txt, 140))} »<br><span class="small muted">${cfg().on ? "Il pourra être restauré depuis l'onglet Corbeille et historique." : "Cette suppression est définitive."}</span>`, "Supprimer", go); };
  ACT.prvMemoEd = el => { const X = X0(); const m = el.dataset.id ? memoById(el.dataset.id) : X.memo[+el.dataset.i]; if (!m) return; if (!m.id) m.id = uid(); openModal({ type: "prvEdit", what: "memo", id: m.id, k: m.tool, txt: m.txt, tag: m.tag }); };
  /* ---------- commentaire du réviseur (note) ---------- */
  ACT.prvCommDel = el => { const k = el.dataset.k; const t = prvTool(k); if (!t.comm) { toast("Le commentaire est déjà vide."); return; }
    ask("Effacer le commentaire", `Le commentaire de la feuille « ${esc(lib(k))} » sera effacé.<br><span class="small muted">${cfg().on ? "Il reste disponible dans la corbeille et dans les versions." : ""}</span>`, "Effacer", () => { if (cfg().on) toBin("note", k, t.comm); log("Commentaire effacé", k, t.comm, { prev: t.comm }); t.comm = ""; t.majPar = me(); t.majLe = now(); Store.touch(); render(); toast("Commentaire effacé."); }); };
  ACT.prvCommVer = el => { const u = UI.sub.prvb ||= {}; u.ver = u.ver === el.dataset.k ? "" : el.dataset.k; render(); };
  ACT.prvCommRest = el => { const X = X0(); const h = X.hist.find(x => x.id === el.dataset.id); if (!h || h.prev == null) return; const t = prvTool(h.k); log("Version rétablie", h.k, h.prev, { prev: t.comm || "" }); t.comm = h.prev; t.majPar = me(); t.majLe = now(); Store.touch(); render(); toast("Version du " + when(h.at) + " rétablie."); };
  const _cc = CHG.prvComm; let lastK = "", lastV = null, lastT = 0;
  CHG.prvComm = function (el) { const k = el.dataset.k; const t = prvTool(k); const old = t.comm || ""; const r = _cc.apply(this, arguments);
    if (old !== (t.comm || "")) { const X = X0(); const h = X.hist[0]; const fresh = h && h.what === "Commentaire modifié" && h.k === k && h.by === me() && Date.now() - new Date(h.at).getTime() < 120000;
      if (fresh) { h.det = short(t.comm, 220); h.at = now(); } else log("Commentaire modifié", k, short(t.comm, 220), { prev: old }); }
    return r; };
  /* ---------- lignes des feuilles ---------- */
  const lineDel = (orig, getL) => function (el) { const k = el.dataset.k, i = +el.dataset.i; let L; try { L = getL(el); } catch (e) { L = null; } const row = L && L[i];
    if (!row) return orig.apply(this, arguments);
    const txt = Object.values(row).filter(v => v !== "" && v != null && typeof v !== "object").slice(0, 4).join(" · ");
    const go = () => { if (cfg().on) toBin("ligne", k, row, { idx: i, g: el.dataset.g || "" }); log("Ligne supprimée", k, txt); orig.call(this, el); };
    if (!Object.values(row).some(v => v !== "" && v != null)) return orig.call(this, el);
    ask("Supprimer la ligne", `Ligne « ${esc(short(txt, 120))} » de la feuille « ${esc(lib(k))} ».${cfg().on ? '<br><span class="small muted">Restaurable depuis la corbeille.</span>' : ""}`, "Supprimer", go); };
  if (ACT.prvLDel) ACT.prvLDel = lineDel(ACT.prvLDel, el => prvTool(el.dataset.k).lines);
  if (ACT.p2Del) ACT.p2Del = lineDel(ACT.p2Del, el => { const t = prvTool(el.dataset.k); return el.dataset.g === "__lines" ? t.lines : p2G(t, el.dataset.g); });
  /* ---------- feuille entière ---------- */
  ACT.prvReset = el => { const k = el.dataset.k; const X = X0(); const t = X.t[k]; if (!t || !Object.keys(t).length) { toast("Cette feuille est déjà vierge."); return; }
    ask("Réinitialiser la feuille", `Toutes les données saisies de la feuille « ${esc(lib(k))} » (lignes, données complémentaires, commentaire, statut) seront retirées. Les écritures déjà générées ne sont pas supprimées.${cfg().on ? '<br><span class="small muted">La feuille complète reste restaurable depuis la corbeille.</span>' : ""}`, "Réinitialiser", () => { if (cfg().on) toBin("feuille", k, t); log("Feuille réinitialisée", k, ""); const gen = t.gen || []; delete X.t[k]; if (gen.length) prvTool(k).gen = gen; Store.touch(); render(); toast("Feuille réinitialisée."); }); };
  /* ---------- corbeille ---------- */
  ACT.prvBinRest = el => { const X = X0(); const i = X.trash.findIndex(x => x.id === el.dataset.id); if (i < 0) return; const b = X.trash[i]; const d = deep(b.data);
    if (b.kind === "memo") { if (!d.id || X.memo.some(m => m.id === d.id)) d.id = uid(); X.memo.splice(Math.min(b.idx ?? X.memo.length, X.memo.length), 0, d); }
    else if (b.kind === "ligne") { const t = prvTool(b.k); let L = t.lines; if (b.g && b.g !== "__lines" && typeof p2G === "function") L = p2G(t, b.g); L.splice(Math.min(b.idx ?? L.length, L.length), 0, d); }
    else if (b.kind === "note") { const t = prvTool(b.k); if (t.comm) { toBin("note", b.k, t.comm); } t.comm = d; t.majPar = me(); t.majLe = now(); }
    else if (b.kind === "feuille") { const cur = X.t[b.k]; if (cur && Object.keys(cur).length > 1) toBin("feuille", b.k, cur); X.t[b.k] = d; }
    X.trash = X.trash.filter(x => x.id !== b.id); log((KIND[b.kind] || "Élément") + " restauré", b.k, b.kind === "memo" ? d.txt : b.kind === "note" ? d : ""); Store.touch(); render(); toast((KIND[b.kind] || "Élément") + " restauré."); };
  ACT.prvBinPurge = el => { if (typeof canPurge === "function" && !canPurge()) { toast("La suppression définitive est réservée à l'éditeur."); return; } const X = X0(); const b = X.trash.find(x => x.id === el.dataset.id); if (!b) return;
    confirmBox("Suppression définitive", "Cet élément sera effacé définitivement. Cette action est irréversible.", "Supprimer définitivement", () => { X.trash = X.trash.filter(x => x.id !== b.id); log((KIND[b.kind] || "Élément") + " supprimé définitivement", b.k, b.kind === "memo" ? b.data.txt : ""); Store.touch(); render(); }, true); };
  ACT.prvBinEmpty = () => { if (typeof canPurge === "function" && !canPurge()) { toast("La suppression définitive est réservée à l'éditeur."); return; } const X = X0(); const n = X.trash.length; if (!n) return;
    confirmBox("Vider la corbeille", `Les <b>${n}</b> éléments de la corbeille du programme de révision seront effacés définitivement.`, "Tout supprimer définitivement", () => { X.trash = []; log("Corbeille vidée", "", n + " élément(s)"); Store.touch(); render(); }, true); };
  ACT.prvBinF = el => { (UI.sub.prvb ||= {}).f = el.dataset.v; render(); };
  /* ---------- fenêtre de modification d'un mémo ---------- */
  const _rm = renderModal; renderModal = function () { const M = UI.modal; if (!M || M.type !== "prvEdit") return _rm.apply(this, arguments);
    return `<div class="modal-bg"><div class="modal" style="max-width:560px"><div class="modal-h"><h3>Modifier le mémo</h3><button class="x" data-act="closeModal" aria-label="Fermer">×</button></div><div class="modal-b"><p class="small muted" style="margin-top:0">Feuille : ${esc(lib(M.k))}</p>
      <label class="f">Nature<select class="in" id="prvEdTag">${Object.entries(PRV_TAG).map(([kk, [i, l]]) => `<option value="${kk}" ${kk === M.tag ? "selected" : ""}>${i} ${l}</option>`).join("")}</select></label>
      <label class="f">Texte<textarea class="in" id="prvEdTxt" rows="5" data-autofocus>${esc(M.txt || "")}</textarea></label></div>
      <div class="modal-f" style="display:flex;justify-content:space-between;gap:8px;padding:12px 18px"><button class="btn ghost danger" data-act="prvMemoDel" data-id="${M.id}">🗑 Supprimer</button><span><button class="btn" data-act="closeModal">Annuler</button> <button class="btn pri" data-act="prvEdSave">Enregistrer</button></span></div></div></div>`; };
  ACT.prvEdSave = () => { const M = UI.modal; if (!M) return; const m = memoById(M.id); const txt = (($("#prvEdTxt") || {}).value || "").trim(); if (!txt) { toast("Le texte est vide : utilisez « Supprimer » pour retirer le mémo."); return; } const tag = ($("#prvEdTag") || {}).value || M.tag;
    if (m) { if (m.txt !== txt || m.tag !== tag) { log("Mémo modifié", m.tool, txt, { prevMemo: { txt: m.txt, tag: m.tag }, mid: m.id }); m.txt = txt; m.tag = tag; m.majPar = me(); m.majLe = now(); Store.touch(); } } UI.modal = null; render(); toast("Mémo mis à jour."); };
  ACT.prvMemoRest = el => { const X = X0(); const h = X.hist.find(x => x.id === el.dataset.id); if (!h || !h.prevMemo) return; const m = memoById(h.mid); if (!m) { toast("Ce mémo n'existe plus : restaurez-le d'abord depuis la corbeille."); return; } log("Mémo : version rétablie", m.tool, h.prevMemo.txt, { prevMemo: { txt: m.txt, tag: m.tag }, mid: m.id }); Object.assign(m, h.prevMemo); Store.touch(); render(); toast("Version précédente du mémo rétablie."); };

  /* ---------- rendu : feuille de travail ---------- */
  const memoRow = m => { const tg = PRV_TAG[m.tag] || ["•", m.tag]; return `<div class="prv-memo ${m.clos ? "clos" : ""}"><span>${tg[0]}</span><div style="flex:1;min-width:0"><b>${esc(tg[1])}</b> · <small class="muted">${esc(m.auteur || "")} · ${frDate(m.date)}${m.majLe ? " · modifié par " + esc(m.majPar || "") + " le " + frDate(m.majLe.slice(0, 10)) : ""}</small><p>${esc(m.txt)}</p></div><div class="pvb-act"><button class="pvb-i" data-act="prvMemoEd" data-id="${m.id}" title="Modifier le mémo">✎</button><button class="pvb-i" data-act="prvMemoClos" data-i="${prvSt().memo.indexOf(m)}" title="${m.clos ? "Rouvrir" : "Lever le point"}">${m.clos ? "↺" : "✓"}</button><button class="pvb-i del" data-act="prvMemoDel" data-id="${m.id}" title="Supprimer le mémo">🗑</button></div></div>`; };
  const _ws = VIEWS.prvWs; if (typeof _ws === "function") VIEWS.prvWs = function () { let h = _ws.apply(this, arguments); const mk = (h.match(/data-act="prvMemoAdd" data-k="([^"]*)"/) || [])[1]; if (mk == null) return h; const k = mk; const X = X0(); X.memo.forEach(m => { if (!m.id) m.id = uid(); });
    const a = h.indexOf('<section class="card"><div class="card-h"><h2>Mémos</h2>'); if (a >= 0) { const z = h.indexOf('<div class="row" style="gap:6px;margin-top:8px">', a); if (z > a) { const memos = X.memo.filter(m => m.tool === k); h = h.slice(0, a) + `<section class="card"><div class="card-h"><h2>Mémos</h2><span class="small muted">${memos.length} mémo(s)</span></div><div class="card-b">${memos.map(memoRow).join("") || '<p class="muted small">Aucun mémo sur cette feuille.</p>'}` + h.slice(z); } }
    const t = prvTool(k); const vers = X.hist.filter(x => x.k === k && x.prev != null && x.prev !== ""); const u = UI.sub.prvb || {};
    h = h.replace('<h2>Commentaire du réviseur</h2></div><div class="card-b">', `<h2>Commentaire du réviseur</h2><div class="row" style="gap:4px">${vers.length ? `<button class="btn sm ghost" data-act="prvCommVer" data-k="${k}">🕘 Versions (${vers.length})</button>` : ""}${t.comm ? `<button class="btn sm ghost danger" data-act="prvCommDel" data-k="${k}" title="Effacer le commentaire (restaurable)">🗑 Effacer</button>` : ""}</div></div><div class="card-b">${u.ver === k ? `<div class="pvb-ver">${vers.slice(0, 12).map(v => `<div><small class="muted">${when(v.at)} · ${esc(v.by)} · ${esc(v.what)}</small><p>${esc(short(v.prev, 260))}</p><button class="btn sm" data-act="prvCommRest" data-id="${v.id}">↺ Rétablir cette version</button></div>`).join("")}</div>` : ""}`);
    const nb = X.trash.length; const tb = `<div class="pvb-bar"><span class="small muted">${t.majPar ? "Dernière mise à jour par " + esc(t.majPar) + " le " + frDate((t.majLe || "").slice(0, 10)) : ""}</span><span style="flex:1"></span><button class="btn sm ghost" data-act="spTab" data-sp="prv" data-i="${SPACES.prv.tabs.findIndex(x => x[0] === "prvBin")}">🗑 Corbeille${nb ? " (" + nb + ")" : ""} · 🕘 Historique</button><button class="btn sm ghost danger" data-act="prvReset" data-k="${k}" title="Retirer toutes les données de cette feuille (restaurable)">↺ Réinitialiser la feuille</button></div>`;
    const g = h.lastIndexOf('<div class="grid g2" style="align-items:start"><section class="card"><div class="card-h"><h2>Commentaire du réviseur');
    return g >= 0 ? h.slice(0, g) + tb + h.slice(g) : h + tb; };
  /* ---------- rendu : liste des mémos ---------- */
  const _mv = VIEWS.prvMemo; if (typeof _mv === "function") VIEWS.prvMemo = function () { const X = X0(); X.memo.forEach(m => { if (!m.id) m.id = uid(); }); let h = _mv.apply(this, arguments);
    return h.replace(/<button class="vl-b" data-act="prvMemoDel" data-i="(\d+)">✕<\/button>/g, (s, i) => { const m = X.memo[+i]; return m ? `<span class="nw"><button class="pvb-i" data-act="prvMemoEd" data-id="${m.id}" title="Modifier">✎</button><button class="pvb-i del" data-act="prvMemoDel" data-id="${m.id}" title="Supprimer">🗑</button></span>` : s; }); };
  /* ---------- onglet Corbeille et historique ---------- */
  VIEWS.prvBin = () => { const X = X0(); const can = typeof canPurge === "function" ? canPurge() : true; const u = UI.sub.prvb ||= {}; const f = u.f || "bin";
    const bin = X.trash.map(b => `<tr><td><span class="pill">${esc(KIND[b.kind] || b.kind)}</span></td><td>${esc(lib(b.k))}</td><td>${esc(short(b.kind === "memo" ? (PRV_TAG[b.data.tag] || [""])[0] + " " + b.data.txt : b.kind === "note" ? b.data : b.kind === "ligne" ? Object.values(b.data).filter(v => v !== "" && v != null && typeof v !== "object").join(" · ") : "Lignes, données, commentaire et statut", 120))}</td><td class="small muted nw">${esc(b.by)}<br>${when(b.at)}</td><td class="r nw"><button class="btn sm pri" data-act="prvBinRest" data-id="${b.id}">↺ Restaurer</button>${can ? ` <button class="btn sm ghost danger" data-act="prvBinPurge" data-id="${b.id}">✕ Définitif</button>` : ""}</td></tr>`).join("");
    const hist = X.hist.map(x => `<tr><td class="small mono nw">${when(x.at)}</td><td>${esc(x.by)}</td><td><b>${esc(x.what)}</b></td><td>${esc(lib(x.k))}</td><td class="small">${esc(x.det)}</td><td class="r nw">${x.prev != null && x.prev !== "" && x.k ? `<button class="btn sm" data-act="prvCommRest" data-id="${x.id}" title="Remettre le commentaire tel qu'il était avant">↺ Rétablir l'avant</button>` : x.prevMemo ? `<button class="btn sm" data-act="prvMemoRest" data-id="${x.id}">↺ Rétablir l'avant</button>` : ""}</td></tr>`).join("");
    return PRV_H("Corbeille et historique", "Tout ce qui a été supprimé ou modifié dans le programme de révision de cet exercice : restauration en un clic, avec la date, l'heure et l'auteur.", can && X.trash.length ? `<button class="btn ghost danger" data-act="prvBinEmpty">Vider la corbeille</button>` : "") +
      `<div class="pvb-seg"><button class="${f === "bin" ? "on" : ""}" data-act="prvBinF" data-v="bin">🗑 Corbeille <span>${X.trash.length}</span></button><button class="${f === "hist" ? "on" : ""}" data-act="prvBinF" data-v="hist">🕘 Historique <span>${X.hist.length}</span></button></div>
      ${f === "bin" ? `<section class="card"><div class="card-h"><h2>Éléments supprimés</h2><span class="small muted">${can ? "Restaurer ou supprimer définitivement." : "Restauration possible ; la suppression définitive est réservée à l'éditeur."}</span></div>${bin ? `<div class="tw"><table class="t"><thead><tr><th>Type</th><th>Feuille</th><th>Contenu</th><th>Supprimé par</th><th></th></tr></thead><tbody>${bin}</tbody></table></div>` : `<div class="card-b muted">La corbeille est vide.</div>`}</section>`
      : `<section class="card"><div class="card-h"><h2>Historique des modifications</h2></div>${hist ? `<div class="tw"><table class="t"><thead><tr><th>Date</th><th>Utilisateur</th><th>Action</th><th>Feuille</th><th>Détail</th><th></th></tr></thead><tbody>${hist}</tbody></table></div>` : `<div class="card-b muted">Aucune opération enregistrée pour l'instant.</div>`}</section>`}`; };
  try { if (SPACES.prv && !SPACES.prv.tabs.some(t => t[0] === "prvBin")) SPACES.prv.tabs.push(["prvBin", "Corbeille et historique"]); const C = NAV2.find(n => n[0] === "compta"); if (C && !C[2].includes("prvBin")) C[2].push("prvBin"); } catch (e) { }
  /* ---------- réglages ---------- */
  CHG.prvBinCfg = el => { S.prvBinCfg = Object.assign(cfg(), { [el.dataset.k]: el.value === "1" ? 1 : 0 }); Store.touch(); toast("Réglage enregistré"); render(); };
  const _p = VIEWS.params; if (typeof _p === "function") VIEWS.params = function () { const h = _p.apply(this, arguments); if (typeof S === "undefined" || !S) return h; const c = cfg();
    const sel = (k, l, hint) => `<label class="f">${l}<select class="in" data-ch="prvBinCfg" data-k="${k}"><option value="1" ${c[k] ? "selected" : ""}>Oui</option><option value="0" ${c[k] ? "" : "selected"}>Non</option></select><small class="muted">${hint}</small></label>`;
    const card = `<section class="panel" style="margin-bottom:14px"><div class="panel-h"><h2>🗂 Programme de révision : suppression et historique</h2></div><div class="panel-b"><div class="grid g2">${sel("on", "Corbeille et historique", "Oui : les mémos, notes, lignes et feuilles supprimés vont dans la corbeille (restaurables). Non : suppression immédiate.")}${sel("conf", "Demander confirmation avant de supprimer", "Une fenêtre de confirmation s'affiche avant chaque suppression.")}</div></div></section>`;
    const i = h.indexOf('<div class="grid g2">'); return i < 0 ? h + card : h.slice(0, i) + card + h.slice(i); };
  const st = document.createElement("style"); st.textContent = `
.pvb-act{display:flex;gap:2px;align-self:flex-start;opacity:.55;transition:opacity .15s}.prv-memo:hover .pvb-act{opacity:1}
.pvb-i{border:0;background:none;width:28px;height:28px;border-radius:8px;cursor:pointer;font-size:13px;color:#475569}.pvb-i:hover{background:#EEF2F7;color:#0f172a}.pvb-i.del:hover{background:#FEE2E2;color:#b91c1c}
.pvb-bar{display:flex;align-items:center;gap:8px;margin:4px 0 12px;flex-wrap:wrap}
.pvb-ver{display:grid;gap:8px;margin-bottom:10px;max-height:300px;overflow:auto}.pvb-ver>div{border:1px solid #E5E7EB;border-radius:10px;padding:8px 10px;background:#F8FAFC}.pvb-ver p{margin:4px 0 6px;white-space:pre-wrap}
.pvb-seg{display:inline-flex;gap:2px;padding:3px;border-radius:10px;background:#F1F5F9;border:1px solid #E5E7EB;margin:0 0 12px}.pvb-seg button{border:0;background:none;padding:7px 14px;border-radius:8px;font:600 13px/1 inherit;color:#64748b;cursor:pointer}.pvb-seg button.on{background:#fff;color:#0f172a;box-shadow:0 1px 3px rgba(15,23,42,.12)}.pvb-seg span{margin-left:4px;font-size:11px;color:#94a3b8}`;
  document.head.appendChild(st);
})();
