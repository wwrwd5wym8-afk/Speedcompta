/* ============================================================================
   Saisie des pièces : MÉMOIRE DES CORRECTIONS (ne jamais refaire la même erreur)
   - dès que vous corrigez une pièce (compte, taux de TVA, ventilation, journal,
     qualification), la correction est mémorisée pour ce tiers (code, SIREN, n° de TVA, nom)
   - elle est appliquée immédiatement aux autres pièces à traiter du même tiers,
     puis à toutes ses prochaines factures, AVANT toute autre reconnaissance
   - taux : si la lecture donne un taux que vous avez déjà corrigé (ex. 20 % → 10 %),
     la correction est reproduite ; si le taux lu est incertain, le taux appris est utilisé
   - ventilation : reproduite au prorata quand elle a été la même sur deux factures
   - visible dans la pièce (« 🧠 Appris ») avec « Oublier » ; réglage Oui/Non dans Paramètres
   ========================================================================== */
const pmOn = () => !(typeof S === "object" && S && S.pmCfg === "0");
const pmStore = () => (S.pzMem ||= {});
function pmKeys(it) { const p = (it.sens === "V" ? (it.inv || {}).acheteur : (it.inv || {}).vendeur) || {}; const t = it.tiers ? tiersBy(it.tiers) : null; const K = [];
  if (it.tiers) K.push("t:" + it.tiers); const sir = String(p.siren || (t && t.siren) || "").replace(/\D/g, ""); if (sir.length === 9) K.push("s:" + sir);
  const vat = String(p.tva || (t && t.tvaIntra) || (typeof qVat === "function" ? qVat(it) : "") || "").replace(/\s/g, "").toUpperCase(); if (vat.length > 6) K.push("v:" + vat);
  const nk = typeof sdKey === "function" ? sdKey(p.nom || (t && t.nom) || "") : ""; if (nk && nk.length >= 4) K.push("n:" + nk); return K.map(k => (it.sens === "V" ? "V" : "A") + k); }
const pmGet = it => { const M = pmStore(); for (const k of pmKeys(it)) if (M[k]) return M[k]; return null; };
const pmTauxLu = it => { const inv = it.inv || {}; const uncertain = (inv.warn || []).some(w => /Taux de TVA non trouvé/.test(w)) || !(inv.tva || []).length; return { taux: ((inv.tva || [])[0] || {}).taux, uncertain }; };
/* enregistrement d'une correction / d'une pièce validée */
function pmLearn(it, why, posted) { posted = posted || why === "post"; if (!pmOn() || !it || !(it.lignes || []).length) return; const T = it.lignes.reduce((a, l) => a + Math.abs(l.ht || 0), 0) || 1; const lu = pmTauxLu(it);
  const L = it.lignes.map(l => ({ c: l.cq && l.cb && l.compte === l.cq ? l.cb : l.compte, cf: l.compte, t: Number(l.taux) || 0, p: Math.round(Math.abs(l.ht || 0) / T * 1000) / 1000, nd: l.nd || 0, lib: l.lib || "" }));
  const prev = pmGet(it) || {}; const m = { n: (prev.n || 0) + (posted ? 1 : 0), le: new Date().toISOString(), by: typeof sdWho === "function" ? sdWho() : "", why: why || prev.why, L, journal: it.journal, nom: (tiersBy(it.tiers) || {}).nom || ((it.sens === "V" ? (it.inv || {}).acheteur : (it.inv || {}).vendeur) || {}).nom || "",
    tfix: Object.assign({}, prev.tfix || {}), vent: L.length > 1 ? ((prev.L || []).length === L.length && prev.L.every((x, i) => x.c === L[i].c && Math.abs(x.p - L[i].p) < 0.01) ? (prev.vent || 0) + (posted ? 1 : 0) : (posted ? 1 : 0)) : 0, corr: (prev.corr || 0) + (why === "corr" ? 1 : 0) };
  if (lu.taux != null && !lu.uncertain && L.length === 1 && L[0].t !== lu.taux) m.tfix[lu.taux] = L[0].t; /* « le taux lu X est en réalité Y » pour ce tiers */
  if (it.q) m.q = { src: it.q.src, rule: it.q.rule, bs: it.q.bs, altx: it.q.altx, coef: it.q.coef, type: it.q.type };
  const M = pmStore(); pmKeys(it).forEach(k => { M[k] = m; }); Store.touch(); }
/* application à une pièce (sauf ce que vous venez de modifier sur cette pièce) */
/* même nature de pièce : acompte (409/419), immobilisation (2), charge (6), produit (7) — une facture d'acompte n'impose pas son compte à la facture de solde */
const pmKind = c => /^4[01]9/.test(c || "") ? "ac" : String(c || "")[0] || "";
const pmSameKind = (a, b) => !b || pmKind(a) === pmKind(b);
/* lecture déjà sûre : une mémoire issue d'une simple comptabilisation (sans correction) ne la remplace pas */
const pmSure = it => { try { const nc = it.nc || {}; return nc.cat && nc.cat !== "nc" && (nc.conf || 0) >= (+sdCfg().seuil || 80) && nc.by !== "mémoire"; } catch (e) { return false; } };
function pmApply(it) { if (!pmOn() || !it || it.statut === "comptabilisee" || it.statut === "supprimee" || it.pmOff) return false; const m = pmGet(it); if (!m || !(m.L || []).length) return false; const L = it.lignes || (it.lignes = []); if (L.some(l => l.pmMan)) return false;
  const T = L.reduce((a, l) => a + (l.ht || 0) + (l.tva || 0), 0); const lu = pmTauxLu(it); let ch = [];
  if (m.L.length > 1 && m.vent >= 2 && L.length === 1 && T) { /* ventilation répétée : reproduite au prorata du TTC */
    const base = L[0]; let reste = T; it.lignes = m.L.map((x, i) => { const ttc = i === m.L.length - 1 ? reste : Math.round(T * x.p); reste -= ttc; const ht = x.t ? Math.round(ttc * 10000 / (10000 + x.t)) : ttc; return Object.assign({}, base, { id: uid(), compte: x.c, cb: x.c, cq: null, taux: x.t, ht, tva: ttc - ht, nd: x.nd, lib: x.lib || base.lib, pm: 1, manual: true }); }); it._vent = true; ch.push("ventilation sur " + m.L.length + " comptes"); }
  else if (m.L.length > 1 && L.length === m.L.length) { L.forEach((l, i) => { if (l.pmMan) return; const x = m.L[i]; if (x.c && l.compte !== x.c && pmSameKind(x.c, l.compte) && (m.corr || !pmSure(it))) { l.compte = x.c; l.cb = x.c; l.cq = null; l.pm = 1; l.manual = true; ch.push("comptes de la ventilation"); } }); }
  else { const x = m.L.slice().sort((a, b) => b.p - a.p)[0]; L.forEach(l => { if (l.manual && !l.pm) return; if (l.pmMan) return; if (x.c && l.compte !== x.c && (l.cb || l.compte) !== x.c && pmSameKind(x.c, l.compte) && !(l.vcat && L.length > 1) && (m.corr || !pmSure(it))) { l.compte = x.c; l.cb = x.c; l.cq = null; ch.push("compte " + x.c); } l.pm = 1;
      let nt = null; if (m.tfix && l.taux != null && m.tfix[l.taux] != null) nt = Number(m.tfix[l.taux]); else if (lu.uncertain && x.t != null) nt = x.t;
      if (nt != null && nt !== Number(l.taux)) { const ttc = (l.ht || 0) + (l.tva || 0); l.taux = nt; l.ht = nt ? Math.round(ttc * 10000 / (10000 + nt)) : ttc; l.tva = ttc - l.ht; ch.push("TVA " + (TAUX_LIB[nt] || nt / 100 + " %")); } }); }
  if (m.journal && journalBy(m.journal) && it.journal !== m.journal) { it.journal = m.journal; ch.push("journal " + m.journal); }
  if (m.q && it.q && typeof qApply === "function") { const man = it.q.man || {}; let k2 = 0; ["src", "rule", "bs", "altx", "coef"].forEach(k => { if (!man[k] && m.q[k] != null && it.q[k] !== m.q[k]) { it.q[k] = m.q[k]; k2++; } }); if (k2) { qApply(it); ch.push("qualification"); } }
  /* tiers déjà appris (facture validée ou corrigée par vous) : la nature est sûre */ if ((m.n || m.corr) && it.nc && it.nc.cat !== "nc") { it.nc.conf = Math.max(it.nc.conf || 0, 96); it.ncOk = true; it.ncBy = "mémoire"; }
  const old = it.pmUsed && it.pmUsed.le === m.le ? it.pmUsed.ch : []; it.pmUsed = { le: m.le, n: m.n, corr: m.corr, ch: [...new Set(old.concat(ch))] }; return ch.length > 0; }
window.pmApply = pmApply; window.pmLearn = pmLearn;
const pmAuto = () => !(typeof S === "object" && S && S.pmAuto === "0");
/* dépôt : les pièces d'un tiers déjà appris, sans aucun point bloquant, sont comptabilisées tout de suite */
(function () { const _add = inboxAddFile; inboxAddFile = async function () { const before = (XS.inbox || []).length; const r = await _add.apply(this, arguments);
  try { if (pmOn() && pmAuto()) { let k = 0; (XS.inbox || []).slice(before).forEach(it => { if (it.statut !== "a_traiter") return; if (!it.pmUsed) pmApply(it); const m = pmGet(it); if (!m || !(m.n || m.corr)) return; if (inboxCheck(it).length || (typeof sdChecks === "function" && sdChecks(it).B.length)) return; if (inboxPost(it, true)) { it.pmAutoPost = 1; xSave("inbox", it); k++; } }); if (k) { (UI._pmAutoN = (UI._pmAutoN || 0) + k); clearTimeout(UI._pmAutoT); UI._pmAutoT = setTimeout(() => { toast("⚡ " + UI._pmAutoN + " facture(s) de tiers connus comptabilisée(s) automatiquement (mémoire de vos corrections)."); UI._pmAutoN = 0; render(); }, 300); } } } catch (e) { console.warn("auto", e); } return r; }; })();
CHG.pmAutoSet = el => { S.pmAuto = el.value; Store.touch(); toast("Réglage enregistré"); render(); };
/* dernière couche de la reconnaissance : après le moteur de nature, la pré-saisie et la qualification */
(function () {
  if (typeof sdApply === "function") { const _a = sdApply; sdApply = function (it) { const r = _a.apply(this, arguments); try { pmApply(it); } catch (e) { console.warn("mémoire", e); } return r; }; }
  if (typeof pzAutoFill === "function") { const _f = pzAutoFill; pzAutoFill = function (it) { const r = _f.apply(this, arguments); try { pmApply(it); } catch (e) { } return r; }; }
  const _ip = inboxPost; inboxPost = function (it) { const ok = _ip.apply(this, arguments); try { if (ok) pmLearn(it, it.lignes.some(l => l.pmMan) ? "corr" : "post", true); } catch (e) { } return ok; };
})();
/* une correction faite à la main : mémorisée tout de suite et propagée aux pièces en attente du même tiers */
function pmCorrected(it) { if (!pmOn() || !it) return; it.lignes.forEach(l => { l.pmMan = 1; }); pmLearn(it, "corr"); let n = 0;
  (XS.inbox || []).forEach(x => { if (x === it || x.statut !== "a_traiter" || x.sens !== it.sens) return; const same = pmKeys(x).some(k => pmKeys(it).includes(k)); if (!same || x.lignes.some(l => l.pmMan)) return; x.lignes.forEach(l => { if (l.pm) delete l.manual; }); if (pmApply(x)) { xSave("inbox", x); n++; } });
  if (n) toast("🧠 Correction mémorisée et appliquée à " + n + " autre(s) pièce(s) de ce " + (it.sens === "V" ? "client" : "fournisseur") + "."); else toast("🧠 Correction mémorisée pour les prochaines factures de ce " + (it.sens === "V" ? "client" : "fournisseur") + ".", 2500); }
(function () { const wrap = (name, test) => { const f = CHG[name]; if (!f) return; CHG[name] = function (el) { const c = typeof pzCur === "function" ? pzCur() : null; const it = c && c.it; const hit = it && it.statut === "a_traiter" && test(el); if (hit) it.lignes.forEach(l => { l.pmMan = 1; }); const r = f.apply(this, arguments); try { if (hit) pmCorrected(it); } catch (e) { } return r; }; };
  wrap("pzAmt", el => ["compte", "taux"].includes(el.dataset.f)); wrap("pzL", el => ["compte", "taux"].includes(el.dataset.f)); wrap("pzNat", el => !!el.value); wrap("pzQual", el => ["src", "rule", "bs", "altx", "coef"].includes(el.dataset.k));
  /* tiers choisi ou changé : la mémoire de ce tiers s'applique aussitôt */
  const f1 = CHG.pzF; if (f1) CHG.pzF = function (el) { const r = f1.apply(this, arguments); try { if (el.dataset.f === "tiers") { const c = pzCur(); const it = c && c.it; if (it && it.statut === "a_traiter" && pmApply(it)) { xSave("inbox", it); render(); } } } catch (e) { } return r; };
  /* saisie en masse */
  const f2 = CHG.sdF; if (f2) CHG.sdF = function (el) { const r = f2.apply(this, arguments); try { const it = typeof sdIt === "function" ? sdIt(el.dataset.id) : null; if (it && it.statut === "a_traiter" && ["compte", "taux"].includes(el.dataset.f)) pmCorrected(it); } catch (e) { } return r; }; })();
ACT.pmForget = () => { const c = pzCur(); const it = c && c.it; if (!it) return; const M = pmStore(); pmKeys(it).forEach(k => delete M[k]); it.lignes.forEach(l => { delete l.pmMan; delete l.pm; }); delete it.pmUsed; Store.touch(); toast("Mémoire de ce tiers effacée."); render(); };
ACT.pmPause = () => { const c = pzCur(); const it = c && c.it; if (!it) return; it.pmOff = 1; delete it.pmUsed; xSave("inbox", it); toast("Mémoire non appliquée à cette pièce."); render(); };
CHG.pmCfgSet = el => { S.pmCfg = el.value; Store.touch(); toast("Réglage enregistré"); render(); };
/* affichage dans la pièce */
(function () { const _v = VIEWS.pieces; if (!_v) return; VIEWS.pieces = function () { let h = _v.apply(this, arguments); try { if (!pmOn() || (PZ().tab && PZ().tab !== "pieces")) return h; const c = pzCur(); const it = c && c.it; if (!it) return h; const m = pmGet(it); if (!m) return h; const u = it.pmUsed;
  const box = `<div class="pm-box"><span class="pm-i">🧠</span><div><b>${u && u.ch.length ? "Appris et appliqué : " + esc(u.ch.join(", ")) : "Mémoire de ce " + (it.sens === "V" ? "client" : "fournisseur")}</b><small>${m.L.map(x => esc(x.c) + " " + esc(String((accLib(x.c) && (accLib(x.c).lib || accLib(x.c))) || "")) + " · " + (TAUX_LIB[x.t] || "0 %") + (m.L.length > 1 ? " · " + Math.round(x.p * 100) + " %" : "")).join(" | ")}${m.tfix && Object.keys(m.tfix).length ? " · taux corrigé : " + Object.entries(m.tfix).map(([a, b]) => (TAUX_LIB[a] || a) + " → " + (TAUX_LIB[b] || b)).join(", ") : ""} · ${m.corr ? m.corr + " correction(s)" : ""}${m.n ? (m.corr ? ", " : "") + m.n + " facture(s) validée(s)" : ""} · ${new Date(m.le).toLocaleDateString("fr-FR")}</small></div>${it.statut === "comptabilisee" ? "" : `<button class="btn sm ghost" data-act="pmPause" title="Ne pas appliquer à cette pièce">Pas pour celle-ci</button><button class="btn sm ghost" data-act="pmForget">Oublier</button>`}</div>`;
  const k = h.indexOf('<div class="pz-card q-card">'); const k2 = k > 0 ? k : h.indexOf('<div class="pz-card"><h4>Montants et imputation</h4>'); if (k2 > 0) h = h.slice(0, k2) + box + h.slice(k2); } catch (e) { } return h; }; })();
(function () { const _p = VIEWS.params; if (!_p) return; VIEWS.params = function () { const h = _p.apply(this, arguments); if (typeof S !== "object" || !S || !S.id) return h; const n = new Set(Object.values(S.pzMem || {})).size;
  return h + `<section class="card lgo-set"><h3 style="margin:0 0 4px">🧠 Mémoire des corrections</h3><label class="lgo-row"><span><b>Reproduire mes corrections sur les prochaines factures</b><small>Compte, taux de TVA, ventilation, journal et qualification corrigés sur une pièce : appliqués aussitôt aux pièces en attente du même tiers et à ses factures suivantes, avant toute autre reconnaissance. ${n} tiers mémorisé(s).</small></span><select class="in sm" data-ch="pmCfgSet"><option value="1" ${pmOn() ? "selected" : ""}>Oui</option><option value="0" ${pmOn() ? "" : "selected"}>Non</option></select></label><label class="lgo-row"><span><b>Comptabiliser automatiquement les factures des tiers déjà appris</b><small>Dès le dépôt, si aucun contrôle ne bloque (montants conformes, date dans un exercice ouvert, pas de doublon) : la facture est enregistrée avec vos comptes et taux habituels. Restent à traiter les pièces nouvelles ou incertaines.</small></span><select class="in sm" data-ch="pmAutoSet"><option value="1" ${pmAuto() ? "selected" : ""}>Oui</option><option value="0" ${pmAuto() ? "" : "selected"}>Non</option></select></label></section>`; }; })();
document.head.appendChild(Object.assign(document.createElement("style"), { textContent: `.pm-box{display:flex;gap:10px;align-items:center;border:1px solid #E9D5FF;background:linear-gradient(90deg,#FAF5FF,#fff);border-radius:14px;padding:10px 12px;margin:10px 0}.pm-box>div{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.pm-box b{color:#5B21B6;font-size:13px}.pm-box small{color:#64748B;font-size:12px;overflow:hidden;text-overflow:ellipsis}.pm-i{font-size:20px}` }));
