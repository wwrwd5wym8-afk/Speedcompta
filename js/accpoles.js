/* ============================================================================
   Accueil › Vos dossiers par pôle (synthèse)
   - Espace éditeur : un dossier global par pôle (Comptabilité, Fiscal, Audit, Consolidation,
     Conseil et finance, Paie, Patrimoine, Juridique, Facturation électronique). Un clic affiche
     les sociétés concernées : vos clients abonnés (selon les modules de leur offre) et vos dossiers
     (selon les pôles que vous leur attribuez), avec les chiffres clés et « Ouvrir ».
   - Espace client : seulement les pôles de son abonnement, avec ses sociétés.
   - L'éditeur garde la main : renommer, masquer, réordonner les pôles, choisir leurs modules,
     attribuer les pôles de chaque dossier (Paramètres de l'accueil, Oui/Non).
   ========================================================================== */
const ACP_DEF = [
  { k: "compta", lib: "Comptabilité", ic: "📒", mods: ["compta", "cli", "fou", "bq", "immo", "rap", "clo", "ohada"], v: "compta" },
  { k: "fisc", lib: "Fiscal", ic: "🧾", mods: ["fisc"], v: "tva" },
  { k: "audit", lib: "Audit", ic: "🔎", mods: ["audit"], v: "audHub" },
  { k: "conso", lib: "Consolidation", ic: "🧩", mods: ["conso", "grp", "fus"], v: "csPer" },
  { k: "conseil", lib: "Conseil et finance", ic: "📈", mods: ["finance", "budget", "cdg", "gem", "subv"], v: "finBP" },
  { k: "paie", lib: "Paie", ic: "👥", mods: ["paie"], v: "paieBoard" },
  { k: "pat", lib: "Patrimoine", ic: "🏛", mods: ["pat", "pp"], v: "patBil" },
  { k: "jur", lib: "Juridique", ic: "⚖️", mods: ["juridique", "dp"], v: "juridique" },
  { k: "pa", lib: "Facturation électronique", ic: "⚡", mods: ["pa"], v: "pa" }
];
function acpCfg() { const c = (typeof CONFIG !== "undefined" && CONFIG && CONFIG.accPoles) || {}; return c; }
function acpOn() { try { return localStorage.getItem("sc:acp") !== "0"; } catch (e) { return true; } }
function acpPoles() { const c = acpCfg(); const o = c.ovr || {}; const L = ACP_DEF.map((p, i) => Object.assign({}, p, o[p.k] || {}, { i: (o[p.k] && o[p.k].ord != null) ? o[p.k].ord : i })).concat((c.add || []).map((p, i) => Object.assign({ ic: "📁", mods: [], v: "dashboard", i: 100 + i }, p)));
  return L.filter(p => !p.off).sort((a, b) => a.i - b.i).filter(p => !p.mods.length || p.mods.some(m => typeof ABO_KEYS === "undefined" || ABO_KEYS.includes(m) || m === "ohada")); }
const acpEd = () => typeof isAdmin === "function" && isAdmin() && !UI._aboPrev;
function acpLicMods(l) { if (Array.isArray(l.modules) && l.modules.length) return l.modules; const o = typeof aboOffer === "function" ? aboOffer(l.offre) : null; if (o && Array.isArray(o.modules) && o.modules.length) return o.modules; return (typeof ABO_SUGG !== "undefined" && ABO_SUGG[l.offre]) || (typeof ABO_KEYS !== "undefined" ? ABO_KEYS : []); }
function acpDosPoles(d) { if (Array.isArray(d.poles)) return d.poles; const s = d.sum || {}; const P = ["compta"]; if (s.regTVA || s.isIS) P.push("fisc"); return P; }
const acpHas = (mods, p) => p.mods.some(m => mods.includes(m));
/* les sociétés d'un pôle */
function acpRows(p) { const R = [];
  if (acpEd()) { (typeof licList === "function" ? licList() : []).filter(l => /@/.test(l.email || "") || l.esp || l.uid).forEach(l => { if (!acpHas(acpLicMods(l), p)) return; const o = typeof aboOffer === "function" ? aboOffer(l.offre) : null; R.push({ t: "cli", id: l.id, nom: l.client || l.email, sub: (o ? o.nom : "") + (l.statut === "suspendu" ? " · suspendu" : l.uid || l.esp ? "" : " · invitation envoyée"), l }); }); }
  const mods = typeof aboMods === "function" ? aboMods() : null;
  (INDEX && INDEX.dossiers || []).forEach(d => { const ok = acpEd() ? acpDosPoles(d).includes(p.k) : (!mods || acpHas(mods, p)); if (ok) R.push({ t: "dos", id: d.id, nom: d.nom, sub: d.demo ? "Démonstration" : "", d }); });
  return R; }
function acpMoney(c) { return c == null ? "—" : (Math.abs(c) >= 1e8 ? (c / 1e8).toFixed(1).replace(".", ",") + " M€" : Math.abs(c) >= 1e5 ? Math.round(c / 1e5) + " k€" : eur(c) + " €"); }
function acpHTML() { if (!acpOn()) return ""; const st = UI.sub.acp ||= { k: "" }; const P = acpPoles(); const mods = typeof aboMods === "function" ? aboMods() : null;
  const show = P.filter(p => acpEd() || !mods || acpHas(mods, p)); if (!show.length) return ""; const rowsOf = {}; show.forEach(p => rowsOf[p.k] = acpRows(p));
  const cur = show.find(p => p.k === st.k);
  const tiles = show.map(p => { const R = rowsOf[p.k]; const nc = R.filter(r => r.t === "cli").length, nd = R.filter(r => r.t === "dos").length; const late = R.reduce((a, r) => a + ((r.d && r.d.sum && r.d.sum.late) || 0), 0);
    return `<button class="acp-t ${st.k === p.k ? "on" : ""} ${R.length ? "" : "empty"}" data-act="acpOpen" data-k="${esc(p.k)}"><span class="acp-ic" aria-hidden="true">${p.ic}</span><span class="acp-n">${esc(p.lib)}</span><b>${R.length}</b><small>${acpEd() ? `${nc} client${nc > 1 ? "s" : ""} · ${nd} dossier${nd > 1 ? "s" : ""}` : `${nd} société${nd > 1 ? "s" : ""}`}${late ? ` · <em>${late} en retard</em>` : ""}</small></button>`; }).join("");
  let panel = ""; if (cur) { const R = rowsOf[cur.k];
    panel = `<div class="acp-p"><div class="acp-ph"><b>${cur.ic} ${esc(cur.lib)}</b><span class="small muted">${R.length} société(s)</span><span class="sp"></span>${acpEd() ? `<button class="btn sm ghost" data-act="acpCfg" title="Renommer, masquer, choisir les modules du pôle">⚙ Pôles</button>` : ""}<button class="btn sm ghost" data-act="acpOpen" data-k="${esc(cur.k)}" aria-label="Fermer">✕</button></div>
      ${R.length ? `<div class="acp-l">${R.map(r => { const s = (r.d && r.d.sum) || {}; const on = r.t === "dos" && S && r.id === S.id;
        const open = r.t === "dos" ? (on ? `<button class="btn sm pri" data-act="go" data-v="${esc(cur.v)}">Ouvrir</button>` : `<button class="btn sm pri" data-act="acpGo" data-id="${esc(r.id)}" data-v="${esc(cur.v)}">Ouvrir</button>`)
          : r.l.uid && window.SC_CLOUD_ON ? `<button class="btn sm pri" data-act="clOpen" data-uid="${esc(r.l.uid)}" data-v="${esc(cur.v)}">Ouvrir</button>` : r.l.esp ? `<button class="btn sm pri" data-act="csOpen" data-id="${esc(r.l.id)}" data-v="${esc(cur.v)}">Ouvrir</button>` : `<span class="small muted">Dès sa 1re connexion</span>`;
        return `<div class="acp-r"><span class="acp-av" aria-hidden="true">${esc(String(r.nom || "?").trim().slice(0, 2).toUpperCase())}</span><div class="acp-rn"><b>${esc(r.nom || "Société")}</b><small>${r.t === "cli" ? "Client abonné" : on ? "Dossier ouvert" : "Mon dossier"}${r.sub ? " · " + esc(r.sub) : ""}${s.exFin ? " · exercice au " + frDate(s.exFin) : ""}</small></div>
          ${r.t === "dos" && s.ca != null ? `<div class="acp-m"><span><small>CA</small><b>${acpMoney(s.ca)}</b></span><span><small>Résultat</small><b class="${s.rn < 0 ? "neg" : ""}">${acpMoney(s.rn)}</b></span><span><small>Trésorerie</small><b>${acpMoney(s.treso)}</b></span>${s.late ? `<span><small>En retard</small><b class="neg">${s.late}</b></span>` : ""}</div>` : `<div class="acp-m"></div>`}
          <div class="acp-a">${acpEd() && r.t === "dos" ? `<button class="btn sm ghost" data-act="acpDos" data-id="${esc(r.id)}" title="Pôles de ce dossier">Pôles</button>` : ""}${open}</div></div>`; }).join("")}</div>`
        : `<div class="acp-e">Aucune société dans ce pôle pour le moment.${acpEd() ? " Activez le module dans une offre, ou attribuez ce pôle à un dossier (bouton « Pôles »)." : ""}</div>`}</div>`; }
  return `<section class="acp"><div class="acp-h"><div><b>${acpEd() ? "Vos dossiers par pôle" : "Vos espaces"}</b><small>${acpEd() ? "Clients abonnés et dossiers du cabinet, regroupés par pôle" : "Les pôles de votre abonnement"}</small></div></div><div class="acp-g">${tiles}</div>${panel}</section>`; }
/* fenêtre : pôles d'un dossier, réglage des pôles (éditeur) */
function acpPop(html) { const o = document.getElementById("acpPop"); if (o) o.remove(); const d = document.createElement("div"); d.id = "acpPop"; d.className = "exo-veil"; d.innerHTML = `<div class="exo" style="width:min(560px,100%)">${html}</div>`; document.body.appendChild(d); d.addEventListener("mousedown", ev => { if (ev.target === d) d.remove(); }); return d; }
Object.assign(ACT, {
  acpOpen: el => { const st = UI.sub.acp ||= {}; st.k = st.k === el.dataset.k ? "" : el.dataset.k; render(); },
  acpGo: async el => { const v = el.dataset.v; await ACT.openDossier({ dataset: { id: el.dataset.id } }); if (v && VIEWS[v] && (typeof aboViewOK !== "function" || aboViewOK(v))) go(v); },
  acpDos: el => { const d = (INDEX.dossiers || []).find(x => x.id === el.dataset.id); if (!d) return; const cur = acpDosPoles(d);
    acpPop(`<div class="exo-h"><b>Pôles de « ${esc(d.nom)} »</b><button class="exo-x" data-act="acpX">✕</button></div><div class="exo-b"><p class="small muted">Cochez les pôles dans lesquels ce dossier apparaît sur l'accueil.</p><div class="acp-ck">${acpPoles().map(p => `<label><input type="checkbox" value="${esc(p.k)}" ${cur.includes(p.k) ? "checked" : ""}> ${p.ic} ${esc(p.lib)}</label>`).join("")}</div></div><div class="exo-f"><div class="exo-a"><button class="btn" data-act="acpX">Annuler</button><button class="btn pri" data-act="acpDosOk" data-id="${esc(d.id)}">Enregistrer</button></div></div>`); },
  acpDosOk: async el => { const d = (INDEX.dossiers || []).find(x => x.id === el.dataset.id); const box = document.getElementById("acpPop"); if (!d || !box) return; const prev = acpDosPoles(d).join(", "); d.poles = [...box.querySelectorAll("input:checked")].map(i => i.value); (d.polesHist ||= []).unshift({ at: new Date().toISOString(), by: UI.userName || "Éditeur", avant: prev }); d.polesHist.length = Math.min(d.polesHist.length, 20); box.remove(); try { await saveIndex(); } catch (e) { } toast("Pôles du dossier enregistrés"); render(); },
  acpX: () => { const b = document.getElementById("acpPop"); if (b) b.remove(); },
  acpCfg: () => { const c = acpCfg(); const o = c.ovr || {}; const all = ABO_MODS.filter(m => !["ia", "equipe", "learn"].includes(m.k));
    acpPop(`<div class="exo-h"><b>Pôles de l'accueil</b><button class="exo-x" data-act="acpX">✕</button></div><div class="exo-b" style="max-height:62vh;overflow:auto"><p class="small muted">Pour tous vos clients. Renommez, masquez, réordonnez et choisissez les modules de chaque pôle.</p>
      ${ACP_DEF.map((p, i) => { const q = Object.assign({}, p, o[p.k] || {}); return `<div class="acp-cf" data-k="${p.k}"><div class="acp-cfh"><input class="in" data-f="ic" value="${esc(q.ic)}" style="width:52px;text-align:center"><input class="in" data-f="lib" value="${esc(q.lib)}" style="flex:1"><input class="in" data-f="ord" type="number" value="${o[p.k] && o[p.k].ord != null ? o[p.k].ord : i}" style="width:64px" title="Ordre"><select class="in" data-f="off"><option value="0" ${q.off ? "" : "selected"}>Affiché</option><option value="1" ${q.off ? "selected" : ""}>Masqué</option></select></div>
        <details><summary class="small">Modules (${q.mods.length})</summary><div class="acp-ck">${all.map(m => `<label><input type="checkbox" data-f="mod" value="${m.k}" ${q.mods.includes(m.k) ? "checked" : ""}> ${esc(m.lib)}</label>`).join("")}</div></details></div>`; }).join("")}
      <label class="lgo-row" style="margin-top:8px"><span><b>Afficher « Vos dossiers par pôle » sur l'accueil</b><small>Pour vous, sur cet appareil</small></span><select class="in sm" id="acpShow"><option value="1" ${acpOn() ? "selected" : ""}>Oui</option><option value="0" ${acpOn() ? "" : "selected"}>Non</option></select></label>
      ${(c.hist || []).length ? `<details><summary class="small">Historique (${c.hist.length})</summary>${c.hist.slice(0, 20).map(h => `<div class="small muted">${frDate(h.at.slice(0, 10))} ${h.at.slice(11, 16)} · ${esc(h.by)} · ${esc(h.txt)}</div>`).join("")}</details>` : ""}</div>
      <div class="exo-f"><div class="exo-a"><button class="btn ghost" data-act="acpReset">Revenir aux pôles Speedix</button><span style="flex:1"></span><button class="btn" data-act="acpX">Annuler</button><button class="btn pri" data-act="acpCfgOk">Enregistrer</button></div></div>`); },
  acpCfgOk: async () => { const box = document.getElementById("acpPop"); if (!box) return; const c = CONFIG.accPoles ||= {}; const prev = JSON.stringify(c.ovr || {}); const ovr = {};
    box.querySelectorAll(".acp-cf").forEach(r => { const k = r.dataset.k; const p = ACP_DEF.find(x => x.k === k); const g = f => (r.querySelector(`[data-f=${f}]`) || {}).value; const mods = [...r.querySelectorAll("[data-f=mod]:checked")].map(i => i.value); const o = {};
      if (g("lib") && g("lib") !== p.lib) o.lib = g("lib"); if (g("ic") && g("ic") !== p.ic) o.ic = g("ic"); if (g("off") === "1") o.off = 1; const ord = Number(g("ord")); if (ord !== ACP_DEF.indexOf(p)) o.ord = ord; if (mods.join() !== p.mods.join()) o.mods = mods; if (Object.keys(o).length) ovr[k] = o; });
    try { localStorage.setItem("sc:acp", (box.querySelector("#acpShow") || {}).value === "0" ? "0" : "1"); } catch (e) { }
    if (JSON.stringify(ovr) !== prev) { c.ovr = ovr; (c.hist ||= []).unshift({ at: new Date().toISOString(), by: UI.userName || "Éditeur", txt: "pôles modifiés (avant : " + prev + ")" }); c.hist.length = Math.min(c.hist.length, 50); try { await ADM.save("Pôles de l'accueil"); } catch (e) { } }
    box.remove(); toast("Pôles enregistrés pour tous vos clients"); render(); },
  acpReset: async () => { const c = CONFIG.accPoles ||= {}; (c.hist ||= []).unshift({ at: new Date().toISOString(), by: UI.userName || "Éditeur", txt: "retour aux pôles Speedix (avant : " + JSON.stringify(c.ovr || {}) + ")" }); c.ovr = {}; try { await ADM.save("Pôles de l'accueil"); } catch (e) { } const b = document.getElementById("acpPop"); if (b) b.remove(); toast("Pôles Speedix rétablis"); render(); }
});
/* insertion sur l'accueil (synthèse et détaillé), sous l'en-tête */
(function () { const _d = VIEWS.dashboard; if (!_d) return; VIEWS.dashboard = function () { const h = _d.apply(this, arguments); let a = ""; try { a = acpHTML(); } catch (e) { console.warn("acp", e); } if (!a) return h;
  const k = h.indexOf('<div class="topbar"'); if (k < 0) return a + h; const re = /<\/?div\b/g; re.lastIndex = k; let d = 0, m; while ((m = re.exec(h))) { d += m[0] === "<div" ? 1 : -1; if (d === 0) { const e = h.indexOf(">", m.index) + 1; return h.slice(0, e) + a + h.slice(e); } } return a + h; }; })();
/* Paramètres : Oui / Non */
(function () { const _p = VIEWS.params; if (!_p) return; VIEWS.params = function () { const h = _p.apply(this, arguments);
  return h + `<section class="card lgo-set"><h3 style="margin:0 0 4px;display:flex;justify-content:space-between;align-items:center">🗂 Accueil : dossiers par pôle${acpEd() ? ' <button class="btn sm" data-act="acpCfg">Gérer les pôles (éditeur) ›</button>' : ""}</h3><label class="lgo-row"><span><b>Afficher « ${acpEd() ? "Vos dossiers par pôle" : "Vos espaces"} » sur l'accueil</b><small>Comptabilité, Fiscal, Audit, Consolidation, Conseil, Paie, Patrimoine…</small></span><select class="in sm" data-ch="acpShow"><option value="1" ${acpOn() ? "selected" : ""}>Oui</option><option value="0" ${acpOn() ? "" : "selected"}>Non</option></select></label></section>`; }; })();
CHG.acpShow = el => { try { localStorage.setItem("sc:acp", el.value); } catch (e) { } toast("Réglage enregistré"); render(); };
document.head.appendChild(Object.assign(document.createElement("style"), { textContent: `
.acp{margin:0 0 16px;background:#fff;border:1px solid #E6EAEE;border-radius:18px;padding:16px 18px}.acp-h{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}.acp-h b{font-size:16px;color:#0F3D3E;display:block}.acp-h small{color:#64748B;font-size:12.5px}
.acp-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}
.acp-t{all:unset;cursor:pointer;display:grid;grid-template-columns:auto 1fr auto;grid-template-rows:auto auto;column-gap:10px;row-gap:2px;align-items:center;padding:12px 14px;border:1px solid #DDE8E5;border-radius:14px;background:#F4F9F7;transition:transform .12s,box-shadow .12s,border-color .12s}
.acp-t:hover{border-color:#9CC9C3;box-shadow:0 4px 14px rgba(15,61,62,.08);transform:translateY(-1px)}.acp-t:focus-visible{outline:2px solid #0F3D3E;outline-offset:2px}.acp-t.on{background:#0F3D3E;border-color:#0F3D3E;color:#fff}.acp-t.on small,.acp-t.on .acp-n{color:#fff}.acp-t.on small em{color:#FDE68A}.acp-t.empty{opacity:.6}
.acp-ic{grid-row:1/3;font-size:20px;width:36px;height:36px;border-radius:10px;background:#fff;display:grid;place-items:center;box-shadow:inset 0 0 0 1px #E2ECE9}.acp-t.on .acp-ic{background:#ffffff1f;box-shadow:none}
.acp-n{font-weight:600;color:#1E3A3A;font-size:14px}.acp-t b{font-size:20px;font-variant-numeric:tabular-nums}.acp-t small{grid-column:2/4;font-size:11.5px;color:#64748B}.acp-t small em{font-style:normal;color:#B45309}
.acp-p{margin-top:14px;border:1px solid #E6EAEE;border-radius:14px;overflow:hidden;animation:mxIn .15s ease-out}.acp-ph{display:flex;align-items:center;gap:10px;padding:10px 14px;background:#F8FAFC;border-bottom:1px solid #EEF1F4}.acp-ph b{color:#0F3D3E}.acp-ph .sp{flex:1}
.acp-r{display:grid;grid-template-columns:auto minmax(0,1.3fr) minmax(0,2fr) auto;gap:12px;align-items:center;padding:10px 14px;border-bottom:1px solid #F1F4F7}.acp-r:last-child{border-bottom:0}.acp-r:hover{background:#FAFCFB}
.acp-av{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:#E6F0EF;color:#0F3D3E;font-size:12px;font-weight:700}.acp-rn{display:flex;flex-direction:column;min-width:0}.acp-rn b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.acp-rn small{color:#64748B;font-size:12px}
.acp-m{display:flex;gap:18px;flex-wrap:wrap}.acp-m span{display:flex;flex-direction:column}.acp-m small{font-size:11px;color:#94A3B8}.acp-m b{font-size:13.5px;font-variant-numeric:tabular-nums}.acp-m b.neg{color:#B42318}.acp-a{display:flex;gap:6px}
.acp-e{padding:18px;color:#64748B;font-size:13px}.acp-ck{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 12px;margin-top:8px}.acp-ck label{font-size:13px;display:flex;gap:6px;align-items:center}
.acp-cf{border:1px solid #EEF1F4;border-radius:12px;padding:10px;margin-top:8px}.acp-cfh{display:flex;gap:6px}
@media(max-width:760px){.acp-r{grid-template-columns:auto minmax(0,1fr)}.acp-m,.acp-a{grid-column:1/3}}` }));
