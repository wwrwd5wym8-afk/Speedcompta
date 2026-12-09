/* ============================================================================
   Filigrane, Couleurs et Diaporama : seulement là où ils servent
   - Filigrane et Couleurs : sur les pages de rapports et d'exports (états financiers, comptes annuels,
     liasse et formulaires fiscaux, analyses, audit, conseil, juridique…), jamais sur la facturation,
     la paie (bulletins), les paramètres, le marketing, la GED, les transferts de dossiers, etc.
   - Diaporama : uniquement sur les rapports qu'on présente (comptes annuels, états financiers,
     analyses, tableaux de bord, business plan, conseil, bilans patrimoniaux…), un seul bouton par page
   - réglages Oui / Non dans Paramètres
   ========================================================================== */
function edsCfg() { let o = {}; try { o = (typeof S !== "undefined" && S && S.edsCfg) || {}; } catch (e) { } return Object.assign({ wm: 1, sl: 1 }, o); }
const EDS_NO_GRP = ["vente", "mkg", "ecom", "params", "ged", "learn", "accueil", "pa"];
const EDS_NO_VIEW = /^(cloture|fec|lettrage|immoImp|payFou|expHist|ereport|echeances|mobApp|maint|langs|actLog|gedCfg|heberg|studio|dossiers|transfer|elPres.*|simiDia|paLog|paieBul|paieDsn|paieSepa|contrats|venteSite|juriModeles|exhist)$/;
const EDS_SL_VIEW = /^(etats|compAnn|pubSit|tftFr|bilImg|rapGest|csFR|csIFRS|grpBoard|ohEtats|cnsDash|cnsHub|cns(Rem|Statut|Fisc|Emb|Prix|Chk|Aides|Plan)|budget|finBP|finEval|finAna|finSim|finStrat|simiRap|audHub|audCcl|audAna|audEsgR|audEsgD|cdgRep|cdgBoard|gemBoard|pat(Bil|Obj)|pp(Home|Pat|Stab|Bud|Ret|Succ|Trans|Dette)|svFd)$/;
function edsGroup(v) { try { return typeof wsGroupOf === "function" ? wsGroupOf(v) || "" : ""; } catch (e) { return ""; } }
function edsReportView(v) { v = v || UI.view || ""; return !EDS_NO_VIEW.test(v) && !EDS_NO_GRP.includes(edsGroup(v)); }
function edsSlideView(v) { v = v || UI.view || ""; return edsReportView(v) && EDS_SL_VIEW.test(v); }
(function () {
  const _mar = modAfterRender; modAfterRender = function () { _mar.apply(this, arguments); try { const mi = document.querySelector(".main-in"); if (!mi) return; const c = edsCfg(); const v = UI.view || "";
      if (c.wm && !edsReportView(v)) mi.querySelectorAll(".wm-chip").forEach(x => x.remove());
      if (c.sl) { const L = [...mi.querySelectorAll(".sl-auto")]; if (!edsSlideView(v)) L.forEach(x => x.remove()); else L.slice(1).forEach(x => x.remove()); } } catch (e) { } };
  CHG.edsCfg = el => { S.edsCfg = Object.assign(edsCfg(), { [el.dataset.k]: el.value === "1" ? 1 : 0 }); Store.touch(); toast("Réglage enregistré"); render(); };
  const _p = VIEWS.params; if (typeof _p === "function") VIEWS.params = function () { const h = _p.apply(this, arguments); const c = edsCfg(); const sel = (k, l, hint) => `<label class="f">${l}<select class="in" data-ch="edsCfg" data-k="${k}"><option value="1" ${c[k] ? "selected" : ""}>Oui</option><option value="0" ${c[k] ? "" : "selected"}>Non</option></select>${hint ? `<small class="muted">${hint}</small>` : ""}</label>`;
    const card = `<section class="panel" style="margin-bottom:14px"><div class="panel-h"><h2>🎯 Filigrane, Couleurs et Diaporama : où les afficher</h2></div><div class="panel-b"><div class="grid g2">${sel("wm", "Filigrane et Couleurs seulement sur les rapports et les exports", "Non : à côté de chaque bouton PDF, dans tout le logiciel.")}${sel("sl", "Diaporama seulement sur les rapports à présenter, un bouton par page", "Non : à côté de chaque bouton PDF.")}</div></div></section>`;
    const i = h.indexOf('<div class="grid g2">'); return i < 0 ? h + card : h.slice(0, i) + card + h.slice(i); };
})();
