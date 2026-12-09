/* ============================================================
   Deux visions du logiciel pour l'éditeur
   🛠 Vision éditeur : tout (espace éditeur, offres, licences, administration).
   🧪 Vision essai client : l'éditeur vit l'expérience exacte d'un client en période d'essai
      — offre choisie, modules de l'offre seulement, bandeau « essai J-x », fin d'essai simulée,
      page d'abonnement — dans la société de démonstration (données fictives : rien ne touche
      les vrais dossiers). Retour à la vision éditeur en un clic, dossier d'origine rouvert.
   ============================================================ */
const VIS_K = "sc:vision";
function visTrial() { return UI.trial || null; }
function visSaveTrial() { try { if (UI.trial) sessionStorage.setItem(VIS_K, JSON.stringify(UI.trial)); else sessionStorage.removeItem(VIS_K); } catch (e) { } }
function visOffers() { try { return (venteCfg().offres || []).filter(o => o && o.id); } catch (e) { return []; } }
function visDays() { const t = visTrial(); if (!t) return 0; const used = Math.max(0, Math.round((Date.now() - Date.parse(t.debut)) / 864e5)) + (t.shift || 0); return Math.max(0, t.jours - used); }
function visEditorOK() { return (typeof isAdmin === "function" && isAdmin()) || !!(UI._ofcSave && UI._ofcSave.access && UI._ofcSave.access.role === "admin"); }

async function visStart(offId, jours) { const o = visOffers().find(x => x.id === offId) || visOffers()[0]; if (!o) { toast("Aucune offre configurée dans l'espace éditeur."); return; }
  const back = S && !S.demo ? S.id : (UI.trial && UI.trial.back) || ""; let demo = (INDEX.dossiers || []).find(d => d.demo);
  try { if (demo && (!S || S.id !== demo.id)) await ACT.openDossier({ dataset: { id: demo.id } }); else if (!demo) await ACT.welDemo(); } catch (e) { console.warn("vision", e); }
  UI.trial = { offre: o.id, jours: jours || +(venteCfg().essai || 14) || 14, debut: new Date().toISOString(), shift: 0, back }; visSaveTrial();
  if (typeof ACT.aboPrev === "function") ACT.aboPrev({ dataset: { o: o.id } }); else { UI.access = { role: "client", statut: "actif", offre: o.id, offres: [o.id], apercu: true }; }
  UI.view = "dashboard"; render(); toast("🧪 Vision essai client · offre « " + o.nom + " » · " + UI.trial.jours + " jours d'essai. Données de démonstration : vos vrais dossiers ne sont pas touchés."); }
async function visStop() { const t = UI.trial; UI.trial = null; visSaveTrial(); UI.modal = null;
  if (typeof ACT.aboPrevExit === "function") ACT.aboPrevExit(); if (t && t.back && (!S || S.id !== t.back)) { try { await ACT.openDossier({ dataset: { id: t.back } }); } catch (e) { } }
  UI.view = "abonnement"; render(); toast("🛠 Retour à la vision éditeur."); }

Object.assign(ACT, {
  visEditor: () => { if (UI.trial) visStop(); },
  visTrialAsk: () => { const O = visOffers(); openModal({ type: "visTrial", d: { o: (O.find(x => x.top) || O[0] || {}).id || "", j: +(venteCfg().essai || 14) || 14 } }); },
  visTrialGo: () => { const d = UI.modal.d; closeModal(); visStart(d.o, Math.max(1, Math.min(90, +d.j || 14))); },
  visOffer: el => { const id = el.dataset.o || el.value; if (!UI.trial || !id) return; UI.trial.offre = id; visSaveTrial(); if (typeof ACT.ofcPrevSwitch === "function") ACT.ofcPrevSwitch({ dataset: { o: id }, value: id }); render(); },
  visEnd: () => { if (!UI.trial) return; UI.trial.shift = UI.trial.jours; visSaveTrial(); openModal({ type: "visEnd" }); },
  visReset: () => { if (!UI.trial) return; confirmBox("Réinitialiser l'essai", "La société de démonstration est recréée à neuf et le compteur d'essai repart à zéro. Vos vrais dossiers ne sont pas touchés.", "Réinitialiser", async () => { const o = UI.trial.offre, j = UI.trial.jours, back = UI.trial.back; await ACT.welDemo(); UI.trial = null; await visStart(o, j); if (UI.trial) { UI.trial.back = back; visSaveTrial(); } }); },
  visSubscribe: el => { const o = visOffers().find(x => x.id === (el.dataset.o || (UI.trial || {}).offre)); closeModal(); toast("Parcours client : le client choisirait ici « " + (o ? o.nom : "") + " » et paierait (virement, carte ou lien de paiement de l'espace éditeur). En essai, aucun paiement n'est enregistré."); if (UI.trial) { UI.trial.shift = 0; UI.trial.debut = new Date().toISOString(); UI.trial.paid = o && o.id; visSaveTrial(); render(); } }
});
Object.assign(CHG, { visTrialF: el => { UI.modal.d[el.dataset.f] = el.value; render(); }, visOffer: el => ACT.visOffer(el) });

(function () { const _rm = renderModal; renderModal = function () { const M = UI.modal; if (!M || (M.type !== "visTrial" && M.type !== "visEnd")) return _rm.apply(this, arguments); const O = visOffers();
  if (M.type === "visTrial") { const d = M.d; return modalFrame("🧪 Vision essai client", `<p class="small muted" style="margin-top:0">Vous entrez dans le logiciel exactement comme un client qui vient de s'inscrire : seulement les modules de l'offre, fonctions éditeur masquées, bandeau d'essai, fin d'essai et abonnement. Tout se passe dans la société de démonstration : vos vrais dossiers ne sont jamais modifiés.</p>
    <div class="vis-offers">${O.map(o => `<label class="vis-o ${d.o === o.id ? "on" : ""}"><input type="radio" name="visO" value="${esc(o.id)}" data-ch="visTrialF" data-f="o" ${d.o === o.id ? "checked" : ""}><b>${esc(o.nom)}</b><span>${o.prix != null ? eur0(o.prix) + " HT / " + esc(o.periode || "mois") : ""}</span><small>${esc(o.desc || "")}</small>${(o.inclus || []).slice(0, 4).map(x => `<i>✓ ${esc(x)}</i>`).join("")}</label>`).join("")}</div>
    <label class="f" style="max-width:220px"><span>Durée de l'essai (jours)</span><input class="in" type="number" min="1" max="90" value="${esc(d.j)}" data-ch="visTrialF" data-f="j"></label>`, `<button class="btn" data-act="closeModal">Annuler</button><button class="btn pri" data-act="visTrialGo">Entrer en vision essai</button>`); }
  const cur = O.find(x => x.id === (UI.trial || {}).offre) || {};
  return modalFrame("Votre période d'essai est terminée", `<p style="margin-top:0">Merci d'avoir essayé <b>Speedix</b>. Pour continuer à utiliser vos données (elles sont conservées), choisissez une offre :</p><div class="vis-offers">${O.map(o => `<div class="vis-o ${o.id === cur.id ? "on" : ""}"><b>${esc(o.nom)}</b><span>${o.prix != null ? eur0(o.prix) + " HT / " + esc(o.periode || "mois") : ""}</span><small>${esc(o.desc || "")}</small>${(o.inclus || []).slice(0, 4).map(x => `<i>✓ ${esc(x)}</i>`).join("")}<button class="btn ${o.top ? "pri" : ""} sm" data-act="visSubscribe" data-o="${esc(o.id)}">Choisir ${esc(o.nom)}</button></div>`).join("")}</div><p class="small muted">Aperçu de l'écran que voit le client à la fin de son essai (simulation éditeur).</p>`, `<button class="btn" data-act="closeModal">Fermer</button>`); }; })();

/* sélecteur de vision dans l'en-tête (éditeur seulement) + bandeau d'essai */
(function () { const _sh = shell; shell = function () { let h = _sh.apply(this, arguments); try { if (!visEditorOK()) return h; const t = visTrial();
  const sw = `<div class="vis-sw" role="group" aria-label="Vision"><button class="${t ? "" : "on"}" data-act="visEditor" title="Vision éditeur : tout le logiciel">🛠 Éditeur</button><button class="${t ? "on" : ""}" data-act="${t ? "visEnd" : "visTrialAsk"}" title="Vivre le logiciel comme un client en essai">🧪 Essai client</button></div>`;
  h = h.replace('<div class="hdr-r">', '<div class="hdr-r">' + sw);
  if (t) { const o = visOffers().find(x => x.id === t.offre) || {}; const j = visDays(); const pct = Math.round(100 * (t.jours - j) / t.jours);
    const bar = `<div class="vis-bar"><span class="vis-ic">🧪</span><div class="vis-t"><b>Essai gratuit · offre ${esc(o.nom || "")}${t.paid ? " · abonné (simulation)" : ""}</b><small>${t.paid ? "Abonnement simulé : le client garde ses données et ses modules." : j ? "Il reste <b>" + j + " jour" + (j > 1 ? "s" : "") + "</b> sur " + t.jours + " — ce que voit votre client." : "Essai terminé : le client doit choisir une offre."}</small><span class="vis-pg"><i style="width:${pct}%"></i></span></div>
      <select class="in sm" data-ch="visOffer" title="Essayer une autre offre">${visOffers().map(x => `<option value="${esc(x.id)}" ${x.id === t.offre ? "selected" : ""}>${esc(x.nom)}</option>`).join("")}</select>
      <button class="btn sm" data-act="visEnd">⏱ Simuler la fin d'essai</button><button class="btn sm" data-act="visReset">↺ Réinitialiser</button><button class="btn sm pri" data-act="visEditor">🛠 Vision éditeur</button></div>`;
    h = h.replace('<div class="main-in">', '<div class="main-in">' + bar); }
  } catch (e) { console.warn("vision", e); } return h; }; })();
/* reprise après rechargement de la page */
try { const t = JSON.parse(sessionStorage.getItem(VIS_K) || "null"); if (t && t.offre) setTimeout(() => { if (UI.trial) return; UI.trial = t; if (typeof ACT.aboPrev === "function" && visEditorOK()) { ACT.aboPrev({ dataset: { o: t.offre } }); } else { UI.trial = null; visSaveTrial(); } }, 1500); } catch (e) { }
document.head.appendChild(Object.assign(document.createElement("style"), { textContent: `
.vis-bar ~ .ofc-bar{display:none!important}.vis-sw{display:inline-flex;background:#EEF2F7;border:1px solid #DCE3EE;border-radius:999px;padding:3px;gap:2px;margin-right:8px}.vis-sw button{border:0;background:transparent;border-radius:999px;padding:6px 12px;font:600 12.5px/1 inherit;color:#475569;cursor:pointer;white-space:nowrap}.vis-sw button.on{background:#0F3D3E;color:#fff;box-shadow:0 2px 8px rgba(15,61,62,.25)}
.vis-bar{display:flex;align-items:center;gap:12px;flex-wrap:wrap;background:linear-gradient(110deg,#4C1D95,#6D28D9 55%,#8B5CF6);color:#fff;border-radius:16px;padding:12px 16px;margin:0 0 16px;box-shadow:0 10px 26px rgba(109,40,217,.22)}.vis-ic{font-size:24px}.vis-t{flex:1;min-width:260px;display:flex;flex-direction:column;gap:3px}.vis-t small{color:#E9DDFF}.vis-pg{display:block;height:5px;background:rgba(255,255,255,.25);border-radius:9px;overflow:hidden;max-width:420px}.vis-pg i{display:block;height:100%;background:#FCD34D}
.vis-bar .btn{background:rgba(255,255,255,.12);color:#fff;border-color:rgba(255,255,255,.3)}.vis-bar .btn.pri{background:#fff;color:#4C1D95}.vis-bar select{background:#fff;color:#1E1B4B;max-width:170px}
.vis-offers{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin:10px 0}.vis-o{border:1px solid #DDE3EE;border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:4px;cursor:pointer;background:#fff}.vis-o.on{border-color:#6D28D9;box-shadow:0 0 0 3px rgba(109,40,217,.15)}.vis-o input{display:none}.vis-o b{font-size:16px}.vis-o span{font-weight:700;color:#4C1D95}.vis-o small{color:#64748B}.vis-o i{font-style:normal;font-size:12.5px;color:#334155}.vis-o .btn{margin-top:6px}` }));
