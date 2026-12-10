/* ============================================================================
   Formation répartie selon l'abonnement
   - client : seulement les leçons des modules de son offre (une offre Comptabilité
     ne voit que les formations comptables) ; les formations réservées à l'éditeur
     (offres, licences, portefeuilles, cabinet, logos, mises à jour, hébergement…) sont masquées
   - éditeur : tout, ou « comme un client » d'une offre choisie, ou « réservé éditeur »
   - réglable dans Paramètres (Oui/Non, éditeur)
   ========================================================================== */
const EL_EDV = new Set(["portef", "monCab", "logosEd", "licences", "majRel", "actLog", "heberg", "maint", "fiscRefEd", "admin", "vente", "supervision"]);
const EL_EDI = new Set(["ofc1", "dr1", "rel1", "cla1", "lge1", "pf1", "cab1"]);
const elEdOnly = l => EL_EDI.has(l.id) || EL_EDV.has(l.view);
const elAudOn = () => !(typeof CONFIG === "object" && CONFIG.elAud === "0");
function elOffMods(id) { const o = typeof aboOffer === "function" ? aboOffer(id) : null; if (o && Array.isArray(o.modules) && o.modules.length) return o.modules; if (o && o.modules === "all") return null; return (typeof ABO_SUGG !== "undefined" && ABO_SUGG[id]) || null; }
function elAud() { const ed = typeof isAdmin === "function" && isAdmin() && !UI._aboPrev; const st = UI.sub.el || {};
  if (ed) { if (st.edit) return { all: 1 }; if (st.aud === "cli") return { mods: elOffMods(st.audOff || ((venteCfg().offres || [])[0] || {}).id) || [] }; if (st.aud === "ed") return { ed: 1 }; return { all: 1 }; }
  if (!elAudOn()) return { all: 1 }; return { mods: elCliMods() }; }
function elCliMods() { let M = null; try { M = typeof aboMods === "function" ? aboMods() : null; } catch (e) { } if (M) return M; return elOffMods(UI._aboPrev || (UI.access && UI.access.offre)) || null; }
function elLessonOK(l, aud) { if (aud.all) return true; if (aud.ed) return elEdOnly(l); if (elEdOnly(l)) return false; if (!l.view) return true; const m = typeof aboViewMod === "function" ? aboViewMod(l.view) : null; if (!m) return true; return aud.mods ? aud.mods.includes(m) : aboOK(m); }
(function () { if (typeof elCourses !== "function") return; const _c = elCourses; elCourses = function () { const C = _c.apply(this, arguments); const aud = elAud(); if (aud.all) return C;
  return C.map(c => { const L = (c.L || []).filter(l => elLessonOK(l, aud)); if (!L.length) return null; return L.length === c.L.length ? c : Object.assign({}, c, { L, quiz: [], part: 1 }); }).filter(Boolean); }; })();
/* bandeau : client (ce qui est inclus) / éditeur (choix de l'affichage) */
(function () { const _h = VIEWS.elHome; VIEWS.elHome = function () { const h = _h.apply(this, arguments); const st = UI.sub.el || {}; if (st.c) return h; const ed = typeof isAdmin === "function" && isAdmin() && !UI._aboPrev; let bar = "";
  if (ed && !st.edit) { const O = venteCfg().offres || []; const n = typeof elCourses === "function" ? elCourses().reduce((a, c) => a + c.L.length, 0) : 0;
    bar = `<div class="ela"><span class="ela-l">Afficher</span><div class="pf-seg">${[["", "Toutes les formations"], ["cli", "Comme un client"], ["ed", "🔒 Réservées à l'éditeur"]].map(([k, l]) => `<button class="${(st.aud || "") === k ? "on" : ""}" data-act="elAud" data-v="${k}">${l}</button>`).join("")}</div>${st.aud === "cli" ? `<select class="in sm" data-ch="elAudOff">${O.map(o => `<option value="${esc(o.id)}" ${(st.audOff || (O[0] || {}).id) === o.id ? "selected" : ""}>Offre ${esc(o.nom)}</option>`).join("")}</select>` : ""}<span class="ela-n">${n} leçon${n > 1 ? "s" : ""}</span></div>
      ${st.aud === "cli" ? `<p class="small muted" style="margin:-6px 0 14px">Exactement ce que voit un client de cette offre : les leçons des modules inclus, sans les formations réservées à l'éditeur.</p>` : ""}`; }
  else if (!ed && elAudOn()) { const M = elCliMods(); if (M) { const names = M.map(k => { try { return aboMod(k).lib; } catch (e) { return ""; } }).filter(Boolean).slice(0, 8);
    bar = `<div class="ela cli"><span>🎓 Formations adaptées à votre abonnement${names.length ? " : " + esc(names.join(", ")) + (M.length > 8 ? "…" : "") : ""}</span></div>`; } }
  if (!bar) return h; const i = h.indexOf('<h2 class="el-h2">'); return i < 0 ? bar + h : h.slice(0, i) + bar + h.slice(i); }; })();
ACT.elAud = el => { const st = UI.sub.el ||= {}; st.aud = el.dataset.v; render(); };
CHG.elAudOff = el => { (UI.sub.el ||= {}).audOff = el.value; render(); };
/* Paramètres (éditeur) */
(function () { const _p = VIEWS.params; if (!_p) return; VIEWS.params = function () { const h = _p.apply(this, arguments); if (!(typeof isAdmin === "function" && isAdmin()) || UI._aboPrev) return h; const on = elAudOn();
  return h + `<section class="card lgo-set"><h3 style="margin:0 0 4px;display:flex;justify-content:space-between;align-items:center">🎓 Formation selon l'abonnement <button class="btn sm" data-act="go" data-v="elHome">Ouvrir ›</button></h3><label class="lgo-row"><span><b>Chaque client ne voit que les formations de son offre</b><small>Les formations réservées à l'éditeur (offres, licences, portefeuilles, cabinet, logos, mises à jour, hébergement) restent masquées pour les clients</small></span><select class="in sm" data-ch="elAudOn"><option value="1" ${on ? "selected" : ""}>Oui</option><option value="0" ${on ? "" : "selected"}>Non</option></select></label></section>`; }; })();
CHG.elAudOn = async el => { CONFIG.elAud = el.value; render(); await ADM.save("Formation selon l'abonnement"); toast("Réglage enregistré"); };
document.head.appendChild(Object.assign(document.createElement("style"), { textContent: `.ela{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:4px 0 16px}.ela-l{font-size:12px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:#94A3B8}.ela-n{margin-left:auto;font-size:13px;color:#64748B}.ela.cli{padding:10px 14px;border-radius:14px;background:#F4F9F7;border:1px solid #DDE8E5;color:#0F3D3E;font-size:14px;font-weight:600}` }));
