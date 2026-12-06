/* ============================================================================
   Transfert des clients du logiciel dans la comptabilité de l'éditeur (À LA DEMANDE)
   - rien d'automatique : l'éditeur choisit la comptabilité du logiciel, puis clique
     « Transférer en client » (un client) ou « Transférer tous les clients »
   - chaque client devient un client (compte 411) de cette comptabilité : dénomination,
     SIREN, n° de TVA intracommunautaire, adresse, dirigeant, e-mail, téléphone, offre et prix ;
     un nouveau transfert met la fiche à jour
   - jamais de doublon : rapprochement par SIREN, e-mail ou nom avec les clients existants
   - les champs que l'éditeur a modifiés lui-même ne sont jamais écrasés
   - réglage : Paramètres › « Comptabilité du logiciel » (choix de la société)
   ========================================================================== */
const cfEd = () => typeof isAdmin === "function" && isAdmin() && !UI._aboPrev && typeof Store !== "undefined" && !Store.as && !Store.asTeam;
const cfDosList = () => ((typeof INDEX !== "undefined" && INDEX && INDEX.dossiers) || []).filter(d => !d.demo);
function cfDosId() { const id = typeof CONFIG === "object" ? CONFIG.factDos : ""; return id && cfDosList().some(d => d.id === id) ? id : ""; }
const cfDosNom = id => (cfDosList().find(d => d.id === id) || {}).nom || "";
function cfTva(siren) { const s = String(siren || ""); if (!/^\d{9}$/.test(s)) return ""; const k = (12 + 3 * (Number(s) % 97)) % 97; return "FR" + String(k).padStart(2, "0") + s; }
const cfNorm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/\b(SARL|SAS|SASU|SA|EURL|SCI|SNC|SELARL|STE|SOCIETE)\b/g, "").replace(/[^A-Z0-9]/g, "");
function cfCode(tiers, nom) { const stop = new Set(["SARL", "SAS", "SASU", "SA", "EURL", "SCI", "SNC", "SELARL", "M", "MME", "MR", "ET", "DE", "DES", "DU", "LA", "LE", "LES", "L", "D", "ETS", "STE", "SOCIETE"]);
  const w = String(nom || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().split(/[^A-Z0-9]+/).filter(x => x && !stop.has(x)); const base = "C" + (w.join("").slice(0, 7) || "CLIENT"); let code = base, i = 2; while (tiers.some(t => t.code === code)) code = base + (i++); return code; }
/* fiche du client → champs du tiers */
function cfFields(l, f) { const V = typeof venteCfg === "function" ? venteCfg() : { offres: [] }; const o = (V.offres || []).find(x => x.id === l.offre) || {};
  const f2 = f || {}; return { nom: f2.nom || l.client || l.email, siren: f2.siren || "", tvaIntra: cfTva(f2.siren), adresse: f2.adresse || "", cp: f2.cp || "", ville: f2.ville || "", email: f2.email || l.email || "", tel: f2.tel || "", contact: f2.dirigeant || "", forme: f2.forme || "",
    abo: { licence: l.id, offre: l.offre || "", offreNom: o.nom || l.offre || "", prix: o.prix || 0, periode: o.periode || "mois", depuis: (f2.onb && f2.onb.le ? String(f2.onb.le).slice(0, 10) : "") || todayISO(), uid: l.uid || "" } }; }
/* applique la fiche à la liste des tiers d'une société ; renvoie { t, created, changed } */
function cfApply(tiers, l, f, prev) { const F = cfFields(l, f); let t = prev && prev.code ? tiers.find(x => x.code === prev.code) : null; let created = false, changed = false;
  if (!t) t = tiers.find(x => x.type === "C" && ((F.siren && x.siren === F.siren) || (F.email && String(x.email || "").toLowerCase() === F.email.toLowerCase()) || (cfNorm(x.nom) && cfNorm(x.nom) === cfNorm(F.nom))));
  if (!t && prev && prev.upd) return { t: null, created: false, changed: false, f: F };
  if (!t) { t = { code: cfCode(tiers, F.nom), type: "C", collectif: "411000", defaut: "706000", taux: 2000, delai: 30, iban: "", auto: true, source: "Speedix · accès client" }; tiers.push(t); created = true; }
  const P = (prev && prev.f) || {};
  for (const k of ["nom", "siren", "tvaIntra", "adresse", "cp", "ville", "email", "tel", "contact", "forme"]) { const v = F[k]; if (!v) continue; if (!t[k] || t[k] === P[k]) { if (t[k] !== v) { t[k] = v; changed = true; } } }
  if (JSON.stringify(t.abo || {}) !== JSON.stringify(Object.assign({}, t.abo || {}, F.abo))) { t.abo = Object.assign({}, t.abo || {}, F.abo); changed = true; }
  return { t, created, changed: changed || created, f: F }; }
/* fiche société du client (version en ligne : lue dans son espace) */
async function cfFiche(l) { if (!l.uid || !Store.db) return null; try { const s = await Store.db.doc("data/users/" + l.uid + "/index").get(); const ix = s.exists ? plain(s.data()) : {}; const cur = ix.current || ((ix.dossiers || [])[0] || {}).id; if (!cur) return null;
    const m = await Store.db.doc("data/users/" + l.uid + "/d_" + cur).get(); if (!m.exists) return null; const d = plain(m.data()); return { nom: d.nom, forme: d.forme, siren: d.siren, adresse: d.adresse, cp: d.cp, ville: d.ville, email: d.email, tel: d.tel, dirigeant: d.dirigeant, onb: d.onb, ok: !!((d.onb && d.onb.ok) || (d.siren && d.adresse && d.dirigeant)) }; } catch (e) { return null; } }
const CF = { busy: false, at: 0, map: null, last: [] };
const cfMapRef = () => Store.db.doc("data/users/" + Store.uid + "/cliTiers");
async function cfLoadMap() { if (CF.map) return CF.map; try { const s = await cfMapRef().get(); CF.map = s.exists ? plain(s.data()) : {}; } catch (e) { CF.map = {}; } CF.map.lic ||= {}; return CF.map; }
async function cfTransfer(ids) { if (!cfEd() || CF.busy) return 0; if (!Store.db || Store.mode !== "db") { toast("Transfert disponible avec l'enregistrement en ligne."); return 0; } const dos = cfDosId(); if (!dos) return 0;
  CF.busy = true; let n = 0; const made = [];
  try { const M = await cfLoadMap(); const L = (typeof licList === "function" ? licList() : []).filter(l => ids.includes(l.id)); if (!L.length) return 0;
    toast("Transfert en cours…");
    const open = typeof S !== "undefined" && S && S.id === dos; let meta = null; const ref = Store.db.doc("data/users/" + Store.uid + "/d_" + dos);
    if (!open) { const s = await ref.get(); if (!s.exists) { toast("Comptabilité du logiciel introuvable."); return 0; } meta = plain(s.data()); }
    const T = open ? (S.tiers ||= []) : (meta.tiers ||= []);
    for (const l of L) { const f = window.SC_CLOUD_ON ? await cfFiche(l) : null; const prev = M.lic[l.id] && M.lic[l.id].dos === dos ? M.lic[l.id] : null; const r = cfApply(T, l, f, prev);
      M.lic[l.id] = { code: r.t.code, dos, f: r.f, sig: JSON.stringify(cfFields(l, f)), at: new Date().toISOString(), nom: r.t.nom, fiche: !!(f && f.ok) }; if (r.created) made.push(r.t.nom + " (" + r.t.code + ")"); if (r.changed) n++; }
    if (n) { if (open) { Store.touch(); await Store.flush(); } else await ref.set(meta); }
    await cfMapRef().set(M);
    toast(made.length ? "🧾 Transféré dans « " + cfDosNom(dos) + " » : " + made.join(", ") + "." : n ? n + " fiche(s) client mise(s) à jour dans « " + cfDosNom(dos) + " »." : "Déjà à jour dans « " + cfDosNom(dos) + " ».");
  } catch (e) { console.warn("transfert clients", e); toast("Transfert impossible pour le moment : " + ((e && e.message) || e)); } finally { CF.busy = false; render(); }
  return n; }
window.cfTransfer = cfTransfer;
const cfInfo = l => (CF.map && CF.map.lic && CF.map.lic[l.id]) || null;
/* ouverture de la comptabilité du logiciel sur la fiche du client */
ACT.cfOpen = async el => { const id = cfDosId(); if (!id) return go("params"); try { await Store.flush(); } catch (e) { } if (!(S && S.id === id)) { const r = await Store.loadDossier(id); if (!r) { toast("Société de facturation introuvable."); return; } setDossier(r.meta, r.ecr); try { INDEX.current = id; await saveIndex(); } catch (e) { } }
  const code = el && el.dataset.code; go(el && el.dataset.v || "tiers"); if (code && typeof tiersBy === "function" && tiersBy(code) && el.dataset.v !== "ventes") { try { openModal({ type: "tiersEdit", d: deep(tiersBy(code)), isNew: false }); } catch (e) { } } };
/* « Transférer en client » : un accès (data-id) ou tous (data-all) ; la comptabilité du logiciel est demandée la première fois */
const cfAll = () => (typeof licList === "function" ? licList() : []).filter(l => /@/.test(l.email || "") || l.client);
ACT.cfGo = el => { const ids = el.dataset.all ? cfAll().map(l => l.id) : [el.dataset.id]; if (!ids.length) { toast("Aucun client à transférer."); return; } if (!cfDosId()) { openModal({ type: "cfDest", ids }); return; } cfTransfer(ids); };
ACT.cfDestOk = async () => { const M = UI.modal; const v = (document.getElementById("cfDestSel") || {}).value; if (!v) { toast("Choisissez la comptabilité du logiciel."); return; } CONFIG.factDos = v; closeModal(); try { await ADM.save("Comptabilité du logiciel : " + cfDosNom(v)); } catch (e) { } cfTransfer(M.ids || []); };
CHG.cfDosSet = async el => { CONFIG.factDos = el.value; render(); try { await ADM.save("Comptabilité du logiciel"); } catch (e) { } toast(el.value ? "Comptabilité du logiciel : " + cfDosNom(el.value) : "Aucune comptabilité du logiciel choisie"); };
(function () { const _rm = renderModal; renderModal = function () { const M = UI.modal; if (!M || M.type !== "cfDest") return _rm.apply(this, arguments); const L = cfDosList();
  return modalFrame("🧾 Transférer en client", `<p style="margin-top:0">Dans quelle comptabilité créer ${M.ids.length > 1 ? "vos " + M.ids.length + " clients" : "ce client"} ? Choisissez la société qui tient la comptabilité du logiciel (celle qui facture les abonnements).</p>
    ${L.length ? `<label class="f">Comptabilité du logiciel<select class="in" id="cfDestSel"><option value="">— choisir —</option>${L.map(d => `<option value="${esc(d.id)}">${esc(d.nom)}</option>`).join("")}</select></label>` : `<div class="banner">Créez d'abord la comptabilité du logiciel dans « Dossiers » (nouvelle société), puis revenez ici.</div>`}
    <p class="small muted">Chaque client devient un client (compte 411) avec sa fiche : SIREN, TVA intracommunautaire, adresse, dirigeant, e-mail, téléphone, offre et prix. Aucun doublon. Choix modifiable dans Paramètres.</p>`, cancelBtn + (L.length ? `<button class="btn pri" data-act="cfDestOk">Transférer</button>` : `<button class="btn pri" data-act="go" data-v="dossiers">Ouvrir Dossiers</button>`)); }; })();
/* Paramètres (éditeur) : la comptabilité du logiciel */
(function () { const _p = VIEWS.params; if (!_p) return; VIEWS.params = function () { const h = _p.apply(this, arguments); if (!cfEd()) return h; const id = cfDosId(); const L = cfDosList();
  return h + `<section class="card lgo-set"><h3 style="margin:0 0 4px">🧾 Comptabilité du logiciel (transfert des clients)</h3>
    <label class="lgo-row"><span><b>Société qui tient la comptabilité du logiciel</b><small>Rien n'est automatique : dans « Clients et accès », « Transférer en client » crée le client (compte 411) dans cette comptabilité avec sa fiche (SIREN, TVA intracommunautaire, adresse, dirigeant, e-mail, téléphone, offre et prix). Aucun doublon ; vos propres modifications ne sont jamais écrasées.</small></span><select class="in sm" data-ch="cfDosSet"><option value="">— choisir —</option>${L.map(d => `<option value="${esc(d.id)}" ${d.id === id ? "selected" : ""}>${esc(d.nom)}</option>`).join("")}</select></label>
    <div class="row" style="gap:8px;margin-top:6px"><button class="btn sm" data-act="cfGo" data-all="1">🧾 Transférer tous les clients</button>${id ? `<button class="btn sm" data-act="cfOpen" data-v="tiers">Voir les clients transférés ›</button>` : ""}</div></section>`; }; })();
/* Clients et accès : boutons « Transférer en client » et « Transférer tous les clients » */
(function () { const _v = VIEWS.licences; if (!_v) return; VIEWS.licences = function () { let h = _v.apply(this, arguments); if (!cfEd()) return h; if (!CF.map && Store.db && Store.mode === "db" && !CF.loading) { CF.loading = true; cfLoadMap().then(() => { if (UI.view === "licences" && !UI.modal) render(); }); }
  h = h.replace(/(<section class="card cl-hub"><div class="cl-hub-h"><div>[\s\S]*?<\/div><\/div>)(<\/div>)/, (m, a, b) => a + `<button class="btn sm" data-act="cfGo" data-all="1" title="Créer tous vos clients dans la comptabilité du logiciel">🧾 Transférer tous les clients</button>` + b);
  h = h.replace(/(<div class="cl-hub-r"><div><b>)([\s\S]*?)(<\/div><div class="cl-hub-b">)/g, (m, a, mid, c) => { const em = (mid.match(/<div class="small muted">([^<·]+)/) || [])[1]; const l = em && licList().find(x => String(x.email || "").trim() === em.trim()); const I = l && cfInfo(l);
    const btn = l ? `<button class="btn sm" data-act="cfGo" data-id="${esc(l.id)}" title="Créer ce client dans la comptabilité du logiciel">${I ? "↻ Mettre à jour la fiche client" : "🧾 Transférer en client"}</button>` : "";
    return a + mid + (I ? `<div class="small" style="margin-top:4px;color:#166534">🧾 Client <b>${esc(I.code)}</b> dans « ${esc(cfDosNom(I.dos))} » · <a class="lnk" data-act="cfOpen" data-code="${esc(I.code)}">fiche</a> · <a class="lnk" data-act="cfOpen" data-v="ventes">facturer</a></div>` : "") + c + btn; });
  return h; }; })();

/* ============================================================================
   Mise à jour AUTOMATIQUE chez l'éditeur quand le client complète ou corrige sa fiche
   (jamais de création) : l'accès créé avec des informations provisoires prend la vraie
   dénomination saisie par le client ; un client déjà transféré dans la comptabilité du
   logiciel voit sa fiche mise à jour (sans écraser les corrections de l'éditeur).
   Au démarrage de l'espace éditeur, à l'ouverture de « Clients et accès », puis toutes les 10 min.
   ========================================================================== */
const CM = { at: 0, busy: false };
async function cliMaj(force) { if (!cfEd() || CM.busy || UI.modal || !window.SC_CLOUD_ON || !Store.db || Store.mode !== "db") return; if (!force && Date.now() - CM.at < 60000) return; CM.busy = true; CM.at = Date.now();
  try { const L = deep(typeof licList === "function" ? licList() : []); let ren = []; const upd = [];
    const M = await cfLoadMap(); const dos = cfDosId();
    for (const l of L) { if (!l.uid) continue; const f = await cfFiche(l); if (!(f && f.ok)) continue;
      const nom = String(f.nom || "").trim(); if (nom && nom !== l.client) { if (!l.clientInit) l.clientInit = l.client || ""; ren.push((l.client || l.email) + " → " + nom); l.client = nom; l.majFiche = new Date().toISOString(); }
      const m = M.lic[l.id]; if (dos && m && m.dos === dos && m.sig !== JSON.stringify(cfFields(l, f))) upd.push(l); }
    if (ren.length) { await licPublish(L, "Dénomination mise à jour par le client"); toast("🔄 Mis à jour avec la fiche du client : " + ren.join(", ")); }
    if (upd.length) { const open = typeof S !== "undefined" && S && S.id === dos; let meta = null; const ref = Store.db.doc("data/users/" + Store.uid + "/d_" + dos); let ok = true;
      if (!open) { const sn = await ref.get(); if (sn.exists) meta = plain(sn.data()); else ok = false; }
      if (ok) { const T = open ? (S.tiers ||= []) : (meta.tiers ||= []); let n = 0;
        for (const l of upd) { const f = await cfFiche(l); const m = M.lic[l.id]; const r = cfApply(T, l, f, Object.assign({}, m, { upd: 1 })); if (!r.t) continue; M.lic[l.id] = Object.assign(m, { code: r.t.code, f: r.f, sig: JSON.stringify(cfFields(l, f)), at: new Date().toISOString(), nom: r.t.nom, fiche: true }); if (r.changed) n++; }
        if (n) { if (open) { Store.touch(); await Store.flush(); } else await ref.set(meta); toast("🔄 " + n + " fiche(s) client mise(s) à jour dans « " + cfDosNom(dos) + " »."); }
        await cfMapRef().set(M); } }
    if ((ren.length || upd.length) && UI.view === "licences" && !UI.modal) render();
  } catch (e) { console.warn("mise à jour clients", e); } finally { CM.busy = false; } }
window.cliMaj = cliMaj;
(function () { const _v = VIEWS.licences; if (!_v) return; VIEWS.licences = function () { const h = _v.apply(this, arguments); try { setTimeout(() => cliMaj(), 0); } catch (e) { } return h; }; })();
(function tick() { if (!window.__SC_READY) return setTimeout(tick, 1500); setTimeout(() => cliMaj(true), 6000); setInterval(() => cliMaj(), 600000); })();
