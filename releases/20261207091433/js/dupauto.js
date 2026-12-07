/* ============================================================================
   Doublons : reconnaissance automatique des factures et opérations en double
   À chaque écriture enregistrée (saisie, facture, import de relevé, GED, FEC…) :
   - FACTURES (achats / ventes, sans banque) :
       · DOUBLON CERTAIN  : même tiers, même n° de facture, même montant
         → écarté automatiquement (mis à la corbeille avec historique, restaurable en 1 clic)
       · DOUBLON PROBABLE : même tiers et même montant à ±5 jours, ou même n° avec un autre montant
   - OPÉRATIONS DE BANQUE / CAISSE : même compte, même montant, même date (ou ±3 jours avec
     libellé proche) → DOUBLON PROBABLE (deux vraies opérations du relevé ne sont jamais signalées)
   - analyse de tout le dossier à l'ouverture ; pastille « Doublons à vérifier » dans la
     comptabilité ; fenêtre côte à côte : Écarter / Garder les deux / Restaurer
   - réglages : Paramètres › Doublons (Oui/Non, écart automatique des doublons certains)
   ========================================================================== */
function dupCfg() { return Object.assign({ on: 1, auto: 1, fac: 1, bq: 1 }, (typeof S === "object" && S && S.dupCfg) || {}); }
const dupN = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const dupPiece = s => dupN(s).replace(/^(FACTURE|FACT|FAC|FCT|NO|NUM|N)(?=[A-Z0-9])/, "").replace(/(^|[A-Z])0+(?=\d)/g, "$1");
const dupWords = s => new Set(String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/\d+/g, " ").split(/[^A-Z]+/).filter(w => w.length > 2 && !/^(VIR|VIREMENT|SEPA|PRLV|PRELEVEMENT|CARTE|CB|PAIEMENT|RECU|EMIS|FACTURE|FACT|REF|DU|LE|LA|LES|DES)$/.test(w)));
function dupSim(a, b) { const A = dupWords(a), B = dupWords(b); if (!A.size && !B.size) return 1; let k = 0; A.forEach(w => { if (B.has(w)) k++; }); return k / Math.max(1, Math.min(A.size, B.size)); }
const dupDays = (a, b) => Math.abs((new Date(a + "T12:00:00") - new Date(b + "T12:00:00")) / 864e5);
function dupJT(e) { const j = typeof journalBy === "function" ? journalBy(e.journal) : null; return (j && j.type) || e.journal; }
/* profil d'une écriture : facture (tiers sans banque) ou opération de trésorerie */
function dupProf(e) { if (!e || !e.lignes || !e.lignes.length || e.journal === "AN" || dupJT(e) === "AN" || e.extDe || /-EXT$/i.test(e.piece || "") || e.dupOk === "*") return null;
  const bq = e.lignes.find(l => /^5[1-3]/.test(l.compte)); if (bq) { const mt = (bq.debit || 0) - (bq.credit || 0); if (!mt) return null; return { k: "bq", e, c: bq.compte, mt, l: bq, txt: (e.libelle || "") + " " + (bq.lib || "") }; }
  const t = e.lignes.find(l => l.aux && /^4[01]/.test(l.compte)); if (!t) return null; const mt = (t.debit || 0) - (t.credit || 0); if (!mt) return null;
  return { k: "fac", e, aux: t.aux, mt, pc: dupPiece(e.piece), l: t }; }
const dupOkPair = (a, b) => ((a.dupOk || []).includes && (a.dupOk || []).includes(b.id)) || ((b.dupOk || []).includes && (b.dupOk || []).includes(a.id));
/* compare deux écritures : null ou { lvl: "c" (certain) | "p" (probable), why } */
function dupCmp(a, b) { if (!a || !b || a.e === b.e || a.k !== b.k || dupOkPair(a.e, b.e)) return null; const cfg = dupCfg();
  if (a.k === "fac") { if (!cfg.fac || a.aux !== b.aux) return null;
    if (a.pc && a.pc === b.pc && a.pc.length >= 2) return a.mt === b.mt ? { lvl: "c", why: "même tiers, même n° de facture « " + (b.e.piece || a.e.piece) + " » et même montant" } : Math.sign(a.mt) === Math.sign(b.mt) ? { lvl: "p", why: "même n° de facture « " + (b.e.piece || a.e.piece) + " » mais montant différent" } : null;
    if (a.mt === b.mt && dupDays(a.e.date, b.e.date) <= 5 && (!a.pc || !b.pc || a.pc !== b.pc)) return (a.pc && b.pc) ? { lvl: "p", why: "même tiers et même montant à " + Math.round(dupDays(a.e.date, b.e.date)) + " jour(s), n° différents" } : { lvl: "p", why: "même tiers et même montant à " + Math.round(dupDays(a.e.date, b.e.date)) + " jour(s)" };
    return null; }
  if (!cfg.bq || a.c !== b.c || a.mt !== b.mt) return null;
  const pa = a.l.pointe, pb = b.l.pointe; if (pa && pb && pa !== pb && !/^[GM]:/.test(pa) && !/^[GM]:/.test(pb)) return null; /* deux lignes distinctes du relevé : vraies opérations */
  const d = dupDays(a.e.date, b.e.date); const sim = dupSim(a.txt, b.txt);
  if (d === 0 && sim >= 0.99) return { lvl: "p", why: "même compte " + a.c + ", même date, même montant et même libellé" };
  if (d <= 3 && sim >= 0.6) return { lvl: "p", why: "même compte " + a.c + ", même montant à " + Math.round(d) + " jour(s), libellés proches" };
  return null; }
/* index rapide par tiers+montant (factures) et compte+montant (banque) */
function dupIndex(list) { const I = new Map(); list.forEach((e, i) => { const p = dupProf(e); if (!p) return; p.i = i; const k = p.k === "fac" ? "f|" + p.aux + "|" + Math.abs(p.mt) : "b|" + p.c + "|" + p.mt; (I.get(k) || I.set(k, []).get(k)).push(p); if (p.k === "fac" && p.pc) { const kp = "n|" + p.aux + "|" + p.pc; (I.get(kp) || I.set(kp, []).get(kp)).push(p); } }); return I; }
function dupFind(e, I) { const p = dupProf(e); if (!p) return null; p.i = E.indexOf(e); const keys = p.k === "fac" ? ["f|" + p.aux + "|" + Math.abs(p.mt)].concat(p.pc ? ["n|" + p.aux + "|" + p.pc] : []) : ["b|" + p.c + "|" + p.mt]; let best = null;
  keys.forEach(k => (I.get(k) || []).forEach(q => { if (q.e === e || q.i > p.i) return; const r = dupCmp(p, q); if (r && (!best || (r.lvl === "c" && best.lvl !== "c"))) best = Object.assign(r, { w: q.e.id }); }));
  return best; }
const DUP = { q: new Set(), t: 0, busy: 0, scanned: "" };
const dupList = () => (typeof E !== "undefined" ? E : []).filter(e => e.dup && E.some(x => x.id === e.dup.w));
const dupLbl = e => `${e.journal} ${e.piece || ""} · ${frDate(e.date)} · ${e.libelle || ""}`.trim();
/* traitement des écritures nouvellement enregistrées */
function dupRun() { const ids = [...DUP.q]; DUP.q.clear(); if (!dupCfg().on || DUP.busy || typeof S !== "object" || !S) return; const L = ids.map(id => E.find(e => e.id === id)).filter(Boolean); if (!L.length) return;
  DUP.busy = 1; const out = { c: [], p: [] };
  try { const I = dupIndex(E); for (const e of L) { const r = dupFind(e, I); if (!r) { if (e.dup) delete e.dup; continue; } e.dup = { w: r.w, lvl: r.lvl, why: r.why, at: new Date().toISOString() };
      const o = E.find(x => x.id === r.w); const free = e.statut !== "valide" && !e.venteId && !e.lignes.some(l => l.lettre || l.pointe) && !(typeof isLocked === "function" && isLocked(e));
      if (r.lvl === "c" && dupCfg().auto && free && L.length <= 200 && typeof ecrDelete === "function") { const rec = ecrDelete([e.id], "Doublon écarté automatiquement : " + dupLbl(e) + " (déjà saisi : " + (o ? dupLbl(o) : "") + ")"); (S.dupLog ||= []).unshift({ at: new Date().toISOString(), rec: rec && rec.id, lib: dupLbl(e), w: o ? dupLbl(o) : "", wid: o ? o.id : "", why: r.why }); S.dupLog.length = Math.min(S.dupLog.length, 200); out.c.push(e); }
      else out.p.push(e); } } finally { DUP.busy = 0; }
  if (out.c.length || out.p.length) { Store.touch(); if (out.c.length) toast("🧹 Doublon écarté automatiquement : " + out.c.map(e => (e.piece || e.libelle || "").slice(0, 30)).join(", ") + " (déjà saisi). Restaurable dans « Doublons ».", 7000); else toast("⚠ Doublon probable : " + out.p.map(e => (e.piece || e.libelle || "").slice(0, 30)).join(", ") + " — à vérifier dans « Doublons ».", 7000); render(); } }
/* analyse complète du dossier (à l'ouverture et sur demande) : signale, n'écarte rien d'existant */
function dupScan(force) { if (!dupCfg().on || typeof S !== "object" || !S || !S.id) return 0; const key = S.id + "|" + E.length; if (!force && DUP.scanned === key) return dupList().length; DUP.scanned = key;
  const I = dupIndex(E); let n = 0; E.forEach(e => { const r = dupFind(e, I); if (r) { if (!e.dup || e.dup.w !== r.w || e.dup.lvl !== r.lvl) e.dup = { w: r.w, lvl: r.lvl, why: r.why, at: new Date().toISOString() }; n++; } else if (e.dup) delete e.dup; }); return n; }
window.dupScan = dupScan;
/* déclencheurs : écriture créée ou modifiée */
(function () { const q = e => { try { if (e && e.id && !DUP.busy) { DUP.q.add(e.id); clearTimeout(DUP.t); DUP.t = setTimeout(dupRun, 0); } } catch (x) { } };
  const _a = addEcr; addEcr = function (e) { const r = _a.apply(this, arguments); q(e); return r; };
  const _s = saveEcr; saveEcr = function (e) { const r = _s.apply(this, arguments); if (e && (e.dup || DUP.q.size)) q(e); return r; }; })();
/* actions */
Object.assign(ACT, {
  dupOpen: () => { dupScan(true); openModal({ type: "dupC" }); },
  dupDrop: el => { const e = E.find(x => x.id === el.dataset.id); if (!e) return; if (e.statut === "valide") { toast("Écriture validée : passez-la d'abord en brouillard (ou extournez-la)."); return; } const o = e.dup && E.find(x => x.id === e.dup.w); const rec = ecrDelete([e.id], "Doublon écarté : " + dupLbl(e)); (S.dupLog ||= []).unshift({ at: new Date().toISOString(), rec: rec && rec.id, lib: dupLbl(e), w: o ? dupLbl(o) : "", wid: o ? o.id : "", why: (e.dup && e.dup.why) || "", man: 1 }); Store.touch(); toast("Doublon écarté (restaurable)."); render(); },
  dupKeep: el => { const e = E.find(x => x.id === el.dataset.id); if (!e || !e.dup) return; const o = E.find(x => x.id === e.dup.w); (e.dupOk = Array.isArray(e.dupOk) ? e.dupOk : []).push(e.dup.w); if (o) (o.dupOk = Array.isArray(o.dupOk) ? o.dupOk : []).push(e.id); delete e.dup; saveEcr(e); Store.touch(); toast("Gardées toutes les deux : ce rapprochement ne sera plus signalé."); render(); },
  dupDropAll: () => { const L = dupList().filter(e => e.dup.lvl === "c" && e.statut !== "valide"); L.forEach(e => ACT.dupDrop({ dataset: { id: e.id } })); toast(L.length ? L.length + " doublon(s) certain(s) écarté(s) (restaurables)." : "Aucun doublon certain à écarter."); },
  dupRest: el => { const L = S.dupLog || []; const x = L.find(y => y.rec === el.dataset.id); const rec = typeof ecrDelH === "function" ? ecrDelH().find(r => r.id === el.dataset.id) : null;
    /* restaurée par l'utilisateur = gardée volontairement : plus jamais signalée avec l'original */
    if (rec) (rec.ecr || []).forEach(e => { const w = (x && x.wid) || (e.dup && e.dup.w); if (w) { e.dupOk = (Array.isArray(e.dupOk) ? e.dupOk : []).concat(w); const o = E.find(y => y.id === w); if (o) o.dupOk = (Array.isArray(o.dupOk) ? o.dupOk : []).concat(e.id); } delete e.dup; });
    DUP.busy = 1; try { if (typeof ecrRestore === "function") ecrRestore(el.dataset.id); } finally { DUP.busy = 0; } DUP.q.clear(); if (x) x.rest = 1; Store.touch(); toast("Écriture restaurée : gardée avec l'originale."); render(); },
  dupGo: el => { const e = E.find(x => x.id === el.dataset.id); if (!e) return; closeModal(); if (typeof ACT.ecrOpen === "function") return ACT.ecrOpen({ dataset: { id: e.id } }); const g = (UI.sub.grid ||= {}); g.j = e.journal; g.m = e.date.slice(0, 7); g.sel = { e: e.id }; go("grille"); },
  dupCfgSet: el => { S.dupCfg = Object.assign(dupCfg(), { [el.dataset.k]: el.value === "1" ? 1 : 0 }); Store.touch(); toast("Réglage enregistré"); render(); } });
CHG.dupCfgSet = el => ACT.dupCfgSet(el);
/* fenêtre « Doublons » : paires côte à côte */
function dupCard(e) { const o = E.find(x => x.id === e.dup.w); if (!o) return ""; const side = (x, tag) => { const p = dupProf(x) || {}; return `<div class="dp-s"><span class="dp-tag ${tag === "Nouvelle" ? "n" : ""}">${tag}</span><b>${esc(x.journal)} · ${esc(x.piece || "sans n°")}</b><span>${frDate(x.date)} · ${esc((x.libelle || "").slice(0, 60))}</span><span class="mono">${eur(Math.abs(p.mt || 0))} €</span><small>${x.statut === "valide" ? "validée" : "brouillard"}${x.lignes.some(l => l.lettre) ? " · lettrée" : ""}${x.lignes.some(l => l.pointe) ? " · rapprochée" : ""}</small></div>`; };
  return `<div class="dp-c ${e.dup.lvl}"><div class="dp-h"><span class="dp-lv">${e.dup.lvl === "c" ? "Doublon certain" : "Doublon probable"}</span><span class="small">${esc(e.dup.why)}</span></div><div class="dp-g">${side(o, "Déjà saisie")}${side(e, "Nouvelle")}</div>
    <div class="dp-a"><button class="btn sm" data-act="dupGo" data-id="${e.id}">Voir l'écriture</button><span style="flex:1"></span><button class="btn sm ghost" data-act="dupKeep" data-id="${e.id}">Garder les deux</button><button class="btn sm pri" data-act="dupDrop" data-id="${e.id}" ${e.statut === "valide" ? "disabled title=\"Écriture validée\"" : ""}>🧹 Écarter la nouvelle</button></div></div>`; }
(function () { const _rm = renderModal; renderModal = function () { const M = UI.modal; if (!M || M.type !== "dupC") return _rm.apply(this, arguments); const L = dupList().sort((a, b) => (a.dup.lvl === "c" ? 0 : 1) - (b.dup.lvl === "c" ? 0 : 1) || b.date.localeCompare(a.date)); const H = (S.dupLog || []).filter(x => x.rec && !x.rest).slice(0, 30); const c = dupCfg();
  return modalFrame("🧹 Doublons", `<p class="small muted" style="margin-top:0">Factures et opérations reconnues automatiquement à chaque enregistrement (saisie, facture, import de relevé, GED, FEC). Les doublons certains sont écartés tout seuls ; les probables attendent votre décision.</p>
    ${L.length ? `<div class="row" style="gap:8px;margin:0 0 10px"><b>${L.length} à vérifier</b><span style="flex:1"></span>${L.some(e => e.dup.lvl === "c" && e.statut !== "valide") ? `<button class="btn sm pri" data-act="dupDropAll">Écarter tous les doublons certains</button>` : ""}</div>${L.map(dupCard).join("")}` : `<div class="dp-ok">✓ Aucun doublon à vérifier dans ce dossier.</div>`}
    ${H.length ? `<details class="dp-hist" ${L.length ? "" : "open"}><summary><b>Doublons écartés</b> <span class="small muted">${H.length} · restaurables</span></summary>${H.map(x => `<div class="dp-hr"><div><b>${esc(x.lib)}</b><small>${x.man ? "écarté par vous" : "écarté automatiquement"} le ${new Date(x.at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })} · ${esc(x.why || "")}${x.w ? " · déjà saisi : " + esc(x.w) : ""}</small></div><button class="btn sm ghost" data-act="dupRest" data-id="${esc(x.rec)}">↺ Restaurer</button></div>`).join("")}</details>` : ""}
    <details class="dp-hist"><summary><b>Réglages</b></summary><div class="grid g2" style="margin-top:8px">${[["on", "Reconnaissance des doublons"], ["auto", "Écarter automatiquement les doublons certains"], ["fac", "Factures d'achat et de vente"], ["bq", "Opérations de banque et caisse"]].map(([k, l]) => `<label class="f">${l}<select class="in" data-ch="dupCfgSet" data-k="${k}"><option value="1" ${c[k] ? "selected" : ""}>Oui</option><option value="0" ${c[k] ? "" : "selected"}>Non</option></select></label>`).join("")}</div></details>`, `<button class="btn" data-act="dupOpen">↻ Réanalyser le dossier</button><button class="btn pri" data-act="closeModal">Fermer</button>`, "lg"); }; })();
/* pastille dans la comptabilité + analyse à l'ouverture du dossier */
const DUP_VIEWS = /^(grille|journaux|jrn|balrev|balance|gl|grandlivre|lettrage|banque|rappro|saisie|compta|tiers|accueil|dashboard|ventes|achats)$/;
(function () { const _m = modAfterRender; modAfterRender = function () { _m.apply(this, arguments); try { let p = document.getElementById("dupPill"); if (!dupCfg().on || typeof S !== "object" || !S || !S.id || UI.modal || !DUP_VIEWS.test(UI.view || "")) { if (p) p.remove(); return; }
  if (DUP.scanned.split("|")[0] !== S.id) { setTimeout(() => { dupScan(); const n = dupList().length; if (n) render(); }, 400); DUP.scanned = S.id + "|pending"; }
  const n = dupList().length; if (!n) { if (p) p.remove(); return; } if (!p) { p = document.createElement("button"); p.id = "dupPill"; p.className = "dup-pill"; p.dataset.act = "dupOpen"; document.body.appendChild(p); }
  const c = dupList().filter(e => e.dup.lvl === "c").length; p.innerHTML = `⚠ <b>${n}</b> doublon${n > 1 ? "s" : ""} à vérifier${c ? ` <i>${c} certain${c > 1 ? "s" : ""}</i>` : ""}`; } catch (e) { } }; })();
/* Paramètres */
(function () { const _p = VIEWS.params; if (!_p) return; VIEWS.params = function () { const h = _p.apply(this, arguments); if (typeof S !== "object" || !S || !S.id) return h; const c = dupCfg(); const sel = (k, l, s) => `<label class="lgo-row"><span><b>${l}</b>${s ? `<small>${s}</small>` : ""}</span><select class="in sm" data-ch="dupCfgSet" data-k="${k}"><option value="1" ${c[k] ? "selected" : ""}>Oui</option><option value="0" ${c[k] ? "" : "selected"}>Non</option></select></label>`;
  return h + `<section class="card lgo-set"><h3 style="margin:0 0 4px">🧹 Doublons de factures et d'opérations</h3>${sel("on", "Reconnaissance automatique des doublons", "À chaque enregistrement : saisie, facture, import de relevé, GED, FEC.")}${sel("auto", "Écarter automatiquement les doublons certains", "Même tiers, même n° de facture et même montant : mis de côté (restaurable), jamais supprimé définitivement.")}${sel("fac", "Factures d'achat et de vente")}${sel("bq", "Opérations de banque et caisse", "Deux lignes distinctes du relevé bancaire ne sont jamais signalées.")}<div class="row" style="margin-top:6px"><button class="btn sm" data-act="dupOpen">Ouvrir les doublons ›</button></div></section>`; }; })();
document.head.appendChild(Object.assign(document.createElement("style"), { textContent: `
.dup-pill{position:fixed;left:50%;transform:translateX(-50%);bottom:18px;z-index:900;border:0;border-radius:999px;padding:10px 16px;background:#7A1F12;color:#fff;font:600 13.5px/1 inherit;box-shadow:0 10px 30px rgba(122,31,18,.35);cursor:pointer;display:flex;gap:6px;align-items:center}.dup-pill i{font-style:normal;background:#fff;color:#7A1F12;border-radius:999px;padding:3px 8px;font-size:12px;margin-left:4px}.dup-pill:hover{background:#94291A}
.dp-c{border:1px solid #F1D3CC;border-radius:14px;padding:12px;margin-bottom:10px;background:#FFFBFA}.dp-c.p{border-color:#F6DFA0;background:#FFFDF5}.dp-h{display:flex;gap:10px;align-items:center;margin-bottom:8px}.dp-lv{font-size:11.5px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;border-radius:999px;padding:3px 9px;background:#B42318;color:#fff}.dp-c.p .dp-lv{background:#B7791F}
.dp-g{display:grid;grid-template-columns:1fr 1fr;gap:8px}.dp-s{display:flex;flex-direction:column;gap:3px;border:1px solid #EDE7E5;border-radius:10px;padding:9px 11px;background:#fff;font-size:13px;min-width:0}.dp-s span{color:#475569;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.dp-s .mono{color:#0F172A;font-weight:700;font-size:14px}.dp-s small{color:#64748B}.dp-tag{align-self:flex-start;font-size:10.5px;font-weight:800;border-radius:6px;padding:2px 7px;background:#EEF3F2;color:#3F5958}.dp-tag.n{background:#FDECEC;color:#B42318}
.dp-a{display:flex;gap:8px;align-items:center;margin-top:10px}.dp-ok{padding:14px;border-radius:12px;background:#E9F6EF;color:#1E5E3F;font-weight:600}
.dp-hist{margin-top:12px;border:1px solid #E3EBEA;border-radius:12px;padding:10px 12px}.dp-hist summary{cursor:pointer}.dp-hr{display:flex;gap:10px;align-items:center;border-top:1px dashed #E8EEEC;padding:8px 0}.dp-hr div{flex:1;display:flex;flex-direction:column;gap:2px;min-width:0}.dp-hr small{color:#64748B}
@media (max-width:640px){.dp-g{grid-template-columns:1fr}.dup-pill{bottom:76px}}` }));
