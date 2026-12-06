/* ============================================================================
   Clients du logiciel créés automatiquement chez l'éditeur, pour la facturation
   - dès qu'un client a activé son accès et complété la fiche de sa société, il est créé
     comme client (compte 411) dans la société de facturation de l'éditeur :
     dénomination, SIREN, n° de TVA intracommunautaire, adresse, dirigeant, e-mail,
     téléphone, offre souscrite et prix ; mis à jour si le client modifie sa fiche
   - jamais de doublon : rapprochement par SIREN, e-mail ou nom avec les clients existants
   - les champs que l'éditeur a modifiés lui-même ne sont jamais écrasés
   - réglages éditeur : Paramètres › « Clients créés automatiquement » (Oui/Non + société)
   ========================================================================== */
const cfOn = () => !(typeof CONFIG === "object" && CONFIG.cliAuto === "0");
const cfEd = () => typeof isAdmin === "function" && isAdmin() && !UI._aboPrev && typeof Store !== "undefined" && !Store.as && !Store.asTeam;
const cfDosList = () => ((typeof INDEX !== "undefined" && INDEX && INDEX.dossiers) || []).filter(d => !d.demo);
function cfDosId() { const L = cfDosList(); const id = CONFIG.factDos; if (id && L.some(d => d.id === id)) return id;
  const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  let c = null; try { c = typeof cabMine === "function" ? cabMine() : null; } catch (e) { }
  const want = [c && c.nom, (typeof venteCfg === "function" ? venteCfg().societe : "")].filter(Boolean).map(norm);
  const m = L.find(d => want.includes(norm(d.nom))); return m ? m.id : ""; }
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
async function cfSync(force) { if (!cfOn() || !cfEd() || CF.busy || !Store.db || Store.mode !== "db") return 0; if (!force && Date.now() - CF.at < 60000) return 0; const dos = cfDosId(); if (!dos) return 0;
  CF.busy = true; CF.at = Date.now(); let n = 0; const made = [];
  try { const M = await cfLoadMap(); const L = (typeof licList === "function" ? licList() : []).filter(l => l.uid && l.statut !== "suspendu" && /@/.test(l.email || ""));
    const todo = []; for (const l of L) { const f = window.SC_CLOUD_ON ? await cfFiche(l) : null; if (window.SC_CLOUD_ON && !(f && f.ok)) continue; const prev = M.lic[l.id]; const sig = JSON.stringify(cfFields(l, f)); if (!force && prev && prev.dos === dos && prev.sig === sig) continue; todo.push({ l, f, prev: prev && prev.dos === dos ? prev : null, sig }); }
    if (!todo.length) return 0;
    const open = typeof S !== "undefined" && S && S.id === dos; let meta = null; const ref = Store.db.doc("data/users/" + Store.uid + "/d_" + dos);
    if (!open) { const s = await ref.get(); if (!s.exists) return 0; meta = plain(s.data()); }
    const T = open ? (S.tiers ||= []) : (meta.tiers ||= []);
    for (const x of todo) { const r = cfApply(T, x.l, x.f, x.prev); M.lic[x.l.id] = { code: r.t.code, dos, sig: x.sig, f: r.f, at: new Date().toISOString(), nom: r.t.nom }; if (r.created) made.push(r.t.nom + " (" + r.t.code + ")"); if (r.changed) n++; }
    if (n) { if (open) { Store.touch(); await Store.flush(); } else await ref.set(meta); }
    await cfMapRef().set(M); CF.last = made;
    if (made.length) toast("🧾 Nouveau client dans « " + cfDosNom(dos) + " » : " + made.join(", ") + ". Prêt à être facturé.");
    if (n && UI.view === "licences" && !UI.modal) render();
  } catch (e) { console.warn("clients auto", e); } finally { CF.busy = false; }
  return n; }
window.cfSync = cfSync;
const cfInfo = l => (CF.map && CF.map.lic && CF.map.lic[l.id]) || null;
/* ouverture de la société de facturation sur la fiche du client */
ACT.cfOpen = async el => { const id = cfDosId(); if (!id) return go("params"); try { await Store.flush(); } catch (e) { } if (!(S && S.id === id)) { const r = await Store.loadDossier(id); if (!r) { toast("Société de facturation introuvable."); return; } setDossier(r.meta, r.ecr); try { INDEX.current = id; await saveIndex(); } catch (e) { } }
  const code = el && el.dataset.code; go(el && el.dataset.v || "tiers"); if (code && typeof tiersBy === "function" && tiersBy(code) && el.dataset.v !== "ventes") { try { openModal({ type: "tiersEdit", d: deep(tiersBy(code)), isNew: false }); } catch (e) { } } };
ACT.cfSyncNow = async () => { toast("Mise à jour des clients…"); const n = await cfSync(true); toast(n ? n + " client(s) créé(s) ou mis à jour ✓" : "Tous vos clients sont déjà à jour ✓"); render(); };
CHG.cfOnSet = async el => { CONFIG.cliAuto = el.value; render(); await ADM.save("Clients créés automatiquement"); toast("Réglage enregistré"); if (el.value !== "0") cfSync(true); };
CHG.cfDosSet = async el => { CONFIG.factDos = el.value; render(); await ADM.save("Société de facturation des clients"); toast("Société de facturation : " + cfDosNom(el.value)); cfSync(true); };
/* Paramètres (éditeur) */
(function () { const _p = VIEWS.params; if (!_p) return; VIEWS.params = function () { const h = _p.apply(this, arguments); if (!cfEd()) return h; const on = cfOn(); const id = cfDosId(); const L = cfDosList();
  return h + `<section class="card lgo-set"><h3 style="margin:0 0 4px">🧾 Clients créés automatiquement pour la facturation</h3>
    <label class="lgo-row"><span><b>Chaque client qui active son accès devient client de votre société</b><small>Dès qu'il a complété la fiche de sa société : dénomination, SIREN, n° de TVA intracommunautaire, adresse, dirigeant, e-mail, téléphone, offre et prix. Compte 411, produit 706000, TVA 20 %. Aucun doublon ; vos propres modifications ne sont jamais écrasées.</small></span><select class="in sm" data-ch="cfOnSet"><option value="1" ${on ? "selected" : ""}>Oui</option><option value="0" ${on ? "" : "selected"}>Non</option></select></label>
    <label class="lgo-row"><span><b>Société qui facture vos clients</b><small>${id ? "Les clients sont créés dans « " + esc(cfDosNom(id)) + " »." : "Choisissez la société qui émet vos factures d'abonnement."}</small></span><select class="in sm" data-ch="cfDosSet"><option value="">— choisir —</option>${L.map(d => `<option value="${esc(d.id)}" ${d.id === id ? "selected" : ""}>${esc(d.nom)}</option>`).join("")}</select></label>
    <div class="row" style="gap:8px;margin-top:6px"><button class="btn sm" data-act="cfSyncNow">↻ Mettre à jour maintenant</button>${id ? `<button class="btn sm" data-act="cfOpen" data-v="tiers">Voir mes clients ›</button>` : ""}</div></section>`; }; })();
/* Clients et accès : client créé chez vous + raccourcis de facturation */
(function () { const _v = VIEWS.licences; if (!_v) return; VIEWS.licences = function () { let h = _v.apply(this, arguments); if (!cfEd() || !cfOn()) return h; if (!CF.map) cfLoadMap().then(() => { if (UI.view === "licences" && !UI.modal) render(); cfSync(); }); else cfSync(); const id = cfDosId();
  if (!id && cfDosList().length) h = h.replace('<section class="card cl-hub">', `<div class="banner" style="margin:0 0 14px"><b>🧾 Où créer vos clients pour les facturer ?</b> Choisissez votre société de facturation : chaque client qui active son accès y sera créé automatiquement. <select class="in sm" data-ch="cfDosSet" style="margin-left:8px"><option value="">— choisir —</option>${cfDosList().map(d => `<option value="${esc(d.id)}">${esc(d.nom)}</option>`).join("")}</select></div><section class="card cl-hub">`);
  h = h.replace(/(<div class="cl-hub-r"><div><b>)([\s\S]*?)(<\/div><div class="cl-hub-b">)/g, (m, a, mid, c) => { const em = (mid.match(/<div class="small muted">([^<·]+)/) || [])[1]; const l = em && licList().find(x => String(x.email || "").trim() === em.trim()); const I = l && cfInfo(l);
    return a + mid + (I ? `<div class="small" style="margin-top:4px;color:#166534">🧾 Client <b>${esc(I.code)}</b> dans « ${esc(cfDosNom(I.dos))} » · <a class="lnk" data-act="cfOpen" data-code="${esc(I.code)}">fiche</a> · <a class="lnk" data-act="cfOpen" data-v="ventes">facturer</a></div>` : "") + c; });
  return h; }; })();
/* au démarrage de l'espace éditeur, puis toutes les 10 minutes */
(function tick() { if (!window.__SC_READY) return setTimeout(tick, 1500); setTimeout(() => cfSync(), 5000); setInterval(() => cfSync(), 600000); })();
